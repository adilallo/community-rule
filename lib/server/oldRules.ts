import {
  isArchivedModuleKind,
  isArchivedRuleId,
  type ArchivedModule,
  type ArchivedRule,
} from "../archivedRule";
import { decodeEntities, htmlWords, readHtmlModules } from "./oldRuleHtml";

/** Stands where an email address was written inside a Rule. */
export const MASKED_EMAIL = "[email address removed]";

// Every repeat has an upper limit, so a long text cannot slow the search down.
const AT_SIGN = "[@\uff20\ufe6b]";
const AT = String.raw`(?:${AT_SIGN}|%40|\s{0,3}(?:\(at\)|\[at\]|\{at\})\s{0,3})`;
const DOT = String.raw`(?:[.\u3002\uff0e\uff61]|\s{0,3}(?:\(dot\)|\[dot\]|\{dot\})\s{0,3})`;
/** Letters with their accents and joiners. */
const WORD = String.raw`\p{L}\p{M}\p{N}_\p{Join_Control}`;
const SYMBOLS = String.raw`\p{So}!#$%&'*+\/=?^${"`"}{|}~\-`;

const ESCAPED = String.raw`\\[\s\S]`;
const CURLY = "\u201c\u201d\u201e\u201f\uff02";
const QUOTED = [
  String.raw`"(?:[^"\\]|${ESCAPED}){0,128}"`,
  String.raw`"(?:[^"${CURLY}\\]|${ESCAPED}){0,128}[${CURLY}]`,
  String.raw`[${CURLY}](?:[^"${CURLY}\\]|${ESCAPED}){0,128}["${CURLY}]`,
].join("|");
/** Not in the standard, but people write them. */
const OTHER_QUOTES = [
  String.raw`'(?:[^'\\]|${ESCAPED}){0,128}'`,
  String.raw`\u2018(?:[^\u2018\u2019\\]|${ESCAPED}){0,128}\u2019`,
  String.raw`\u00ab[^\u00ab\u00bb]{0,128}\u00bb`,
].join("|");
/** The same where the quotes that hold the name have a backslash themselves. */
const QUOTED_TWICE = String.raw`\\"(?:[^"\\]|\\\\\\"|\\[^"]){0,128}\\"`;
const NAME = [
  String.raw`(?:[${WORD}${SYMBOLS}][${WORD}${SYMBOLS}.\u2019]{0,62}\.)?(?:${QUOTED})(?:\.(?:[${WORD}${SYMBOLS}]{1,64}|${QUOTED})){0,8}`,
  QUOTED_TWICE,
  OTHER_QUOTES,
  String.raw`[${WORD}${SYMBOLS}][${WORD}${SYMBOLS}.\u2019]{0,63}`,
].join("|");

const LABEL = String.raw`[\p{L}\p{N}][${WORD}-]{0,62}`;
const DOMAIN = `${LABEL}(?:${DOT}${LABEL})+`;
const LETTERS_LAST = String.raw`${LABEL}(?:${DOT}${LABEL})*${DOT}(?:\p{L}[\p{L}\p{M}]{1,62}|xn--[a-z0-9-]{1,59})(?![${WORD}-])`;
const BRACKETED = String.raw`\[\s{0,3}[^\[\]\s.:]{0,63}[.:][^\[\]\s]{1,255}\s{0,3}\]`;
const COMMENT = String.raw`(?:\([^()]{0,64}\))?`;
/** "robin @ example.org" is an address, "Meet @ 5.30 pm" is not. */
const REST = String.raw`${COMMENT}(?:${AT}${COMMENT}(?:${DOMAIN}|${BRACKETED})|\s{0,3}${AT_SIGN}\s{1,3}(?:${LETTERS_LAST}|${BRACKETED}))`;

/** The start of a web address, with an @ that a page's own name begins with. */
const LINK_START = String.raw`(?:https?:\/\/|www\.)(?:[^\s@?#&="<>]{0,300}\/@)?`;
const EMAIL = new RegExp(`(${LINK_START})|(?:${NAME})${REST}`, "giu");

/** Postgres refuses NUL. The others are invisible or turn the text around. */
const HIDDEN_CHARACTERS =
  // eslint-disable-next-line no-control-regex
  /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u00ad\u061c\u200b\u200e\u200f\u2060-\u2064\u202a-\u202e\u2066-\u2069\ufeff]/g;

const MAX_DEPTH = 200;

export type OldRules = {
  rules: ArchivedRule[];
  /** Deleted, or without a number a link can hold. */
  leftOut: number;
  /** Lines that repeat the number of an earlier line. The first one counts. */
  repeated: number;
  maskedEmails: number;
  /** Numbers of the Rules with no parts, or with parts that cannot be read. */
  withoutParts: string[];
};

/** Keeps what one file's texts had taken out of them. */
function textCleaner() {
  let masked = 0;
  const mask = (text: string) =>
    text
      .toWellFormed()
      .replace(HIDDEN_CHARACTERS, "")
      .replace(EMAIL, (found, linkStart?: string) => {
        if (linkStart) return found;
        masked += 1;
        return MASKED_EMAIL;
      });
  /** Some texts were encoded more than once: "robin&amp;#64;example.org". */
  const maskEncoded = (text: string) => {
    let result = mask(text);
    let plain = result;
    for (let round = 0; round < 3 && plain.includes("&"); round += 1) {
      const before = masked;
      plain = mask(decodeEntities(plain));
      if (masked > before) result = plain;
    }
    return result;
  };
  const clean = (value: unknown): string => {
    if (typeof value !== "string" && typeof value !== "number") return "";
    return maskEncoded(String(value))
      .replace(/\r\n?/g, "\n")
      .replace(/(?<![^\S\n])[^\S\n]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  };
  return { clean, masked: () => masked };
}

type Clean = (_value: unknown) => string;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const decoded = (value: unknown) =>
  typeof value === "string" ? decodeEntities(value) : value;

const hasWords = (module: ArchivedModule) =>
  Boolean(
    module.name ||
    module.text ||
    module.settings.length ||
    module.modules.length,
  );

function settingValue(value: unknown, clean: Clean): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => settingValue(item, clean)).join(", ");
  }
  if (typeof value === "boolean") return String(value);
  return isRecord(value) ? writtenOut(value, clean) : decoded(value);
}

/**
 * As JSON. The words are cleaned first, because JSON puts a backslash before
 * each quote. Two names that become the same both stay.
 */
function writtenOut(value: unknown, clean: Clean): string {
  if (typeof value === "string") return JSON.stringify(clean(decoded(value)));
  if (Array.isArray(value)) {
    return `[${value.map((item) => writtenOut(item, clean)).join(",")}]`;
  }
  if (!isRecord(value)) return JSON.stringify(value);
  const entries = Object.entries(value).map(
    ([name, inner]) => `${writtenOut(name, clean)}:${writtenOut(inner, clean)}`,
  );
  return `{${entries.join(",")}}`;
}

function fromJson(list: unknown, clean: Clean, depth = 0): ArchivedModule[] {
  if (!Array.isArray(list)) return [];
  if (depth > MAX_DEPTH) throw new Error("Too deeply nested.");
  return list
    .filter(isRecord)
    .map((module) => ({
      name: clean(decoded(module.name)),
      kind: isArchivedModuleKind(module.type) ? module.type : null,
      text: clean(decoded(module.summary)),
      settings: Object.entries(isRecord(module.config) ? module.config : {})
        .map(([name, value]) => ({
          name: clean(decoded(name)),
          value: clean(settingValue(value, clean)),
        }))
        .filter(({ value }) => value),
      modules: fromJson(module.modules, clean, depth + 1),
    }))
    .filter(hasWords);
}

function fromHtml(html: string, clean: Clean): ArchivedModule[] {
  const toModules = (
    modules: ReturnType<typeof readHtmlModules>,
  ): ArchivedModule[] =>
    modules
      .map(({ name, text, modules: inner }) => ({
        name: clean(name),
        kind: null,
        text: clean(text),
        settings: [],
        modules: toModules(inner),
      }))
      .filter(hasWords);
  return toModules(readHtmlModules(html));
}

/** One Rule that cannot be read must not stop all the others. */
function readParts(row: Record<string, unknown>, clean: Clean) {
  try {
    const modules = readModules(row.modules, clean);
    if (typeof row.rulewriter === "string") {
      const text = clean(htmlWords(row.rulewriter));
      if (text) {
        modules.push({ name: "", kind: null, text, settings: [], modules: [] });
      }
    }
    return modules;
  } catch {
    return [];
  }
}

/** Newer Rules keep their parts as JSON, the oldest ones as HTML. */
function readModules(value: unknown, clean: Clean): ArchivedModule[] {
  if (typeof value !== "string") return fromJson(value, clean);
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return fromHtml(value, clean);
  }
  return typeof parsed === "string"
    ? readModules(parsed, clean)
    : fromJson(parsed, clean);
}

/**
 * Reads an export of the earlier site, one Rule per line. Deleted Rules are
 * left out, and so is one that does not say whether it was deleted. An error
 * names a line, never what is in it.
 */
export function readOldRules(file: Uint8Array): OldRules {
  let lines: string[];
  try {
    lines = new TextDecoder("utf-8", { fatal: true }).decode(file).split("\n");
  } catch {
    throw new Error("The file is not UTF-8 text.");
  }
  const { clean, masked } = textCleaner();
  const rules = new Map<string, ArchivedRule>();
  const withoutParts: string[] = [];
  let leftOut = 0;
  let repeated = 0;

  lines.forEach((line, index) => {
    if (!line.trim()) return;
    try {
      const row: unknown = JSON.parse(line);
      if (!isRecord(row) || !("rule_id" in row)) throw new Error();
      const number = row.rule_id;
      const id =
        typeof number === "string" || typeof number === "number"
          ? String(number)
          : "";
      if ((row.deleted !== 0 && row.deleted !== "0") || !isArchivedRuleId(id)) {
        leftOut += 1;
        return;
      }
      if (rules.has(id)) {
        repeated += 1;
        return;
      }
      const modules = readParts(row, clean);
      if (modules.length === 0) withoutParts.push(id);
      rules.set(id, {
        id,
        title: clean(decoded(row.name)),
        summary: clean(decoded(row.summary)),
        modules,
      });
    } catch {
      throw new Error(`Line ${index + 1} of the file cannot be read.`);
    }
  });

  return {
    rules: [...rules.values()],
    leftOut,
    repeated,
    maskedEmails: masked(),
    withoutParts,
  };
}
