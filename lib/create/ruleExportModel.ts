import type { CommunityRuleEntry } from "../../app/components/type/CommunityRule/CommunityRule.types";
import exportCopy from "../../messages/en/create/export.json";
import { emptyRuleAgreement, type RuleAgreement } from "../ruleAgreement";
import { communityLogoUrl } from "./communityLogoUrl";
import { communityMark, type CommunityMarkDrawing } from "./communityMark";
import { parsePublishedDocumentForCommunityRuleDisplay } from "./publishedDocumentToDisplaySections";
import { APPLICABLE_SCOPE_LABEL } from "./ruleSectionsFromMethodSelections";
import { askOrganizerUrl } from "../sharePaths";

export type RuleExportSource = {
  id: string;
  title: string;
  summary?: string | null;
  document: Record<string, unknown>;
  finishedAt?: string | Date | null;
  agreementRecorded?: boolean;
  agreementDate?: string | null;
  agreementHow?: string | null;
  agreementChanged?: boolean;
};

export type RuleExportLine = {
  lead?: string;
  body: string;
};

export type RuleExportCard = {
  title: string;
  lines: RuleExportLine[];
};

export type RuleExportSection = {
  title: string;
  cards: RuleExportCard[];
};

export type RuleExportDocument = {
  title: string;
  summary: string;
  /** Stands in for a logo that is missing or cannot be read. */
  mark: CommunityMarkDrawing;
  photoUrl?: string;
  finishedOn?: string;
  agreement?: RuleAgreement;
  sections: RuleExportSection[];
  takeaway: string;
  takeawayLink: string;
  takeawayUrl: string;
  credit: string;
};

/** When the community agreed, and whether the Rule changed after that. */
export function agreementWords(agreement: RuleAgreement): string {
  if (!agreement.recorded) return exportCopy.agreementNotYet;
  const { date, changed } = agreement;
  if (!date) {
    return changed ? exportCopy.agreementChanged : exportCopy.agreementAgreed;
  }
  return (
    changed ? exportCopy.agreementChangedOn : exportCopy.agreementAgreedOn
  ).replace("{date}", () => date);
}

/** Text sizes on paper and the width a paragraph stops at, in CSS pixels. */
export const RULE_TEXT = {
  summary: { size: 16, measure: 560 },
  agreement: { size: 14, measure: 560 },
  body: { size: 14, measure: 490 },
  small: { size: 12, measure: 440 },
} as const;

function leadIn(label: string): string {
  const trimmed = label.trim();
  if (trimmed.length === 0) return "";
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

/** The parts of Unicode kept for scripts written from right to left. */
const RIGHT_TO_LEFT =
  /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc\u{10800}-\u{10fff}\u{1e800}-\u{1efff}]/u;

/** Without these marks the English before it puts its words in the wrong order. */
const inItsOwnDirection = (line: string): string =>
  RIGHT_TO_LEFT.test(line) ? `\u2068${line}\u2069` : line;

/** When and how the community agreed, with the writer's own line breaks. */
export function agreementParagraph(agreement: RuleAgreement): string {
  const words = agreementWords(agreement);
  if (!agreement.recorded || !agreement.how) return words;
  const how = agreement.how.split(/\s*\n\s*/).map(inItsOwnDirection);
  return `${leadIn(words)} ${how.join("\n")}`;
}

function splitParagraphs(text: string): string[] {
  return text
    .trim()
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

function entryLines(entry: CommunityRuleEntry): RuleExportLine[] {
  const lines: RuleExportLine[] = splitParagraphs(entry.body ?? "").map(
    (body) => ({ body }),
  );
  for (const block of entry.blocks ?? []) {
    const [first = block.imageName?.trim() ?? "", ...rest] = splitParagraphs(
      block.label === APPLICABLE_SCOPE_LABEL
        ? block.body.trim().replace(/\s*\n\s*/g, ", ")
        : block.body,
    );
    const lead = leadIn(block.label);
    if (!first && !(block.imageUrl && lead)) continue;
    lines.push(lead.length > 0 ? { lead, body: first } : { body: first });
    lines.push(...rest.map((body) => ({ body })));
  }
  return lines;
}

function finishedOn(
  value: string | Date | null | undefined,
): string | undefined {
  if (value == null) return undefined;
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString().slice(0, 10);
}

const NAMELESS = "Rule";

/** Something other than spaces, control characters and characters no one sees. */
const VISIBLE = /[^\s\p{Cc}\p{Default_Ignorable_Code_Point}]/u;

export function buildRuleExportDocument(
  rule: RuleExportSource,
  origin: string,
): RuleExportDocument {
  const title = VISIBLE.test(rule.title) ? rule.title.trim() : NAMELESS;
  const summary = typeof rule.summary === "string" ? rule.summary.trim() : "";
  const display = parsePublishedDocumentForCommunityRuleDisplay(rule.document);
  const sections: RuleExportSection[] = [];
  for (const section of display) {
    const cards: RuleExportCard[] = [];
    for (const entry of section.entries) {
      const lines = entryLines(entry);
      if (lines.length === 0 && entry.title.trim().length === 0) continue;
      cards.push({ title: entry.title.trim(), lines });
    }
    if (cards.length === 0) continue;
    sections.push({ title: section.categoryName, cards });
  }
  const agreement: RuleAgreement | undefined = rule.agreementRecorded
    ? {
        recorded: true,
        date:
          typeof rule.agreementDate === "string" &&
          rule.agreementDate.trim().length > 0
            ? rule.agreementDate.trim()
            : null,
        how:
          typeof rule.agreementHow === "string" &&
          rule.agreementHow.trim().length > 0
            ? rule.agreementHow.trim()
            : null,
        changed: rule.agreementChanged === true,
      }
    : rule.agreementRecorded === false
      ? emptyRuleAgreement()
      : undefined;
  return {
    title,
    summary,
    mark: communityMark(title),
    photoUrl: communityLogoUrl(rule.document.communityAvatarUrl) ?? undefined,
    finishedOn: finishedOn(rule.finishedAt),
    ...(agreement ? { agreement } : {}),
    sections,
    takeaway: exportCopy.takeaway,
    takeawayLink: exportCopy.takeawayLink,
    takeawayUrl: askOrganizerUrl(origin),
    credit: exportCopy.credit,
  };
}

/** Always quoted: a bare `yes`, `2026-12-23` or `- x` is not a string in YAML. */
export function yamlQuote(value: string): string {
  return JSON.stringify(value);
}

function filenameTitle(title: string): string {
  const cleaned = title
    // eslint-disable-next-line no-control-regex -- control characters are refused in file names
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return VISIBLE.test(cleaned) ? cleaned : NAMELESS;
}

export function exportPdfFilename(title: string): string {
  return `${filenameTitle(title)} Rule.pdf`;
}

export function exportZineFilename(title: string): string {
  return `${filenameTitle(title)} zine.pdf`;
}

export const RULE_MD_FILENAME = exportCopy.ruleMdFilename;
