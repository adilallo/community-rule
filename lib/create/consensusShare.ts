import messages from "../../messages/en/create/customRule/consensusPicker.json";

/**
 * Reads and writes the share of people a decision needs, inside a card's own
 * English sentence. Levels are the stored `consensusLevel`: 51 is more than
 * half, 67 two thirds, 100 everyone, and 0 no set share.
 */

export const CONSENSUS_STOPS = [
  51, 55, 60, 67, 70, 75, 80, 85, 90, 95, 100,
] as const;
export const CONSENSUS_LABELED_STOPS = [51, 67, 75, 100] as const;
export const CONSENSUS_DEFAULT_LEVEL = 75;

const copy = messages.share;
const NO_SET_SHARE = messages.levelNames.none;

export type ShareReading =
  | { kind: "share"; level: number }
  /** The first share named is half or less. */
  | { kind: "tooLow" }
  | { kind: "noSetShare" }
  | { kind: "none" };

type Form =
  /** "at least two thirds", "72%", "all" (of the members). */
  | { type: "amount"; prefix: string; sign: boolean }
  /** "a two-thirds majority", "a unanimous vote", "a majority". */
  | { type: "adjective"; article: string; prefix: string; noun: string }
  /** "everyone", with the clause that follows left alone. */
  | { type: "everyone" }
  /** "every active member who votes". */
  | { type: "everyMember"; rest: string }
  /** "unanimously". */
  | { type: "adverb" };

type NamedShare = {
  start: number;
  end: number;
  /** `null` when half or less. */
  level: number | null;
  form: Form;
};

const UNITS =
  "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(
    " ",
  );
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const PARTS: Record<string, number> = {
  half: 2,
  third: 3,
  quarter: 4,
  fourth: 4,
  fifth: 5,
  sixth: 6,
  seventh: 7,
  eighth: 8,
  ninth: 9,
  tenth: 10,
};
const SYMBOLS: Record<string, number> = {
  "½": 1 / 2,
  "⅓": 1 / 3,
  "⅔": 2 / 3,
  "¼": 1 / 4,
  "¾": 3 / 4,
  "⅗": 3 / 5,
  "⅘": 4 / 5,
  "⅚": 5 / 6,
  "⅞": 7 / 8,
};

const unitWords = UNITS.slice().reverse().join("|");
const NUMBER = `(?:\\d+(?:\\.\\d+)?|(?:a|one)[ -]hundred|(?:${TENS.join("|")})(?:[ -](?:${UNITS.slice(0, 9).join("|")}))?|${unitWords})`;
const PERCENT = "(?:\\s?%|[ -](?:percent|per cent)\\b)";
const PART = `(?:${Object.keys(PARTS).slice(1).join("|")})s?\\b`;
const FRACTION = `(?:${unitWords}|an?)[ -]${PART}|\\d{1,2}\\s?/\\s?\\d{1,2}(?![\\d/])|${NUMBER} out of (?:every )?${NUMBER}\\b|[${Object.keys(SYMBOLS).join("")}]`;
const AMOUNT = `(?:${NUMBER}${PERCENT}|${FRACTION})`;
const PREFIX =
  "(?:at least|more than|over|no less than|no fewer than|not less than|a minimum of|at minimum) ";
const OVER_HALF = `(?:(?:more than|over|greater than) (?:(?:one|a)[ -])?(?:half|(?:50|fifty)${PERCENT})(?! (?:an?|the) (?:hour|day|week|month|year)\\b)|(?:one )?half plus one|50${PERCENT} (?:\\+|plus) (?:1|one))`;
const NOUN = "(?:majority|vote|approval|agreement|support|consent)";
const PEOPLE =
  "(?:members?|people|persons?|participants?|voters?|delegates?|votes?|ballots?|weight|those|us|them|who)";
const MODIFIERS = "(?:active|current|full|voting|single|eligible|other)";

const PATTERNS: Array<[Form["type"] | "half" | "overHalf", string]> = [
  [
    "adjective",
    `(?:${PREFIX})?(?:(?:an?|the) )?${AMOUNT}[ -](?:super-?)?${NOUN}\\b`,
  ],
  [
    "adjective",
    `(?:${PREFIX})?(?:(?:an?|the) )?(?:(?:simple|bare|absolute) )?majority\\b(?: (?:vote|approval|support)\\b)?`,
  ],
  [
    "adjective",
    `(?:(?:an?|the) )?unanimous\\b(?: (?:vote|approval|agreement|support|consent|decision)\\b)?`,
  ],
  ["adverb", "unanimously\\b"],
  ["overHalf", `(?:at least )?${OVER_HALF}`],
  ["amount", `(?:${PREFIX})?${AMOUNT}`],
  ["half", `(?:${PREFIX})?(?:(?:one|a)[ -])?half\\b`],
  ["amount", `all(?= of (?:[\\w-]+ ){0,4}?${PEOPLE}\\b)`],
  ["amount", "all(?= who (?:vote|take part|are)\\b)"],
  ["amount", `all(?= (?:the|our|those|its) (?:[\\w-]+ ){0,3}?${PEOPLE}\\b)`],
  [
    "everyMember",
    `all (?:${MODIFIERS} )*(?:members|people|participants|voters|delegates)\\b`,
  ],
  [
    "everyMember",
    `every (?:${MODIFIERS} )*(?:member|person|participant|voter|delegate)\\b(?: who (?:votes|takes part|is active)\\b)?(?: (?:agrees|says|supports|votes|approves|accepts)\\b)?`,
  ],
  ["everyone", "(?:everyone|everybody)\\b"],
];

const PLURAL: Record<string, string> = {
  member: "members",
  person: "people",
  participant: "participants",
  voter: "voters",
  delegate: "delegates",
  votes: "vote",
  takes: "take",
  is: "are",
  agrees: "agree",
  says: "say",
  supports: "support",
  approves: "approve",
  accepts: "accept",
};

function numberFrom(words: string): number {
  if (/^\d/.test(words)) return Number(words);
  if (/hundred$/.test(words)) return 100;
  const [first, second] = words.split(/[ -]/);
  const tens = TENS.indexOf(first);
  if (tens >= 0)
    return (tens + 2) * 10 + (second ? UNITS.indexOf(second) + 1 : 0);
  return UNITS.indexOf(first) + 1;
}

/** The share as a part of one, or `null` when the words are not a share. */
function amountFrom(text: string): number | null {
  const words = text.toLowerCase();
  const percent = new RegExp(`(${NUMBER})${PERCENT}`).exec(words);
  if (percent) return numberFrom(percent[1]) / 100;
  const outOf = new RegExp(`(${NUMBER}) out of (?:every )?(${NUMBER})`).exec(
    words,
  );
  if (outOf) return numberFrom(outOf[1]) / numberFrom(outOf[2]);
  const digits = /(\d{1,2})\s?\/\s?(\d{1,2})/.exec(words);
  if (digits) return Number(digits[1]) / Number(digits[2]);
  const symbol = Object.keys(SYMBOLS).find((key) => words.includes(key));
  if (symbol) return SYMBOLS[symbol];
  const spelled = new RegExp(`(${unitWords}|an?)[ -](${PART})`).exec(words);
  if (!spelled) return null;
  const top = /^an?$/.test(spelled[1]) ? 1 : numberFrom(spelled[1]);
  return top / PARTS[spelled[2].replace(/s$/, "")];
}

function levelFromAmount(amount: number): number | null {
  if (amount <= 0.5) return null;
  if (amount >= 1) return 100;
  return Math.min(99, Math.max(51, Math.round(amount * 100)));
}

/** "a quarter of an hour" and "everyone can join" are not shares of a vote. */
function isAboutSomethingElse(
  type: string,
  matched: string,
  before: string,
  after: string,
): boolean {
  if (/(?:^|[^\w])(?:less than|fewer than|under|below) $/i.test(before))
    return !/(?:no|not) (?:less|fewer) than $/i.test(before);
  if (
    /^(?: of)? (?:an?|the|each|every) (?:hour|day|week|month|year)\b/i.test(
      after,
    )
  )
    return true;
  if (type === "everyone" || type === "everyMember") {
    if (/\b(?:not|tells?|asks?|to|for|with) $/i.test(before)) return true;
    return /^(?: who [\w-]+(?: part)?)?,? (?:can|may|could|gets?|(?:has|have)(?! to)|hears?|knows?|will be|is (?:told|asked|invited|welcome)|are (?:told|asked|invited|welcome))\b/i.test(
      after,
    );
  }
  if (type === "adjective") {
    if (/\bsuper $/i.test(before)) return true;
    // "Two thirds vote yes" is an amount of people, not "a two-thirds vote".
    return (
      amountFrom(matched) !== null &&
      !/majority$|-\w+ \w+$|(?:^|t )(?:an?|the) /i.test(matched)
    );
  }
  // "A third person", unlike "a third of the members".
  if (type === "amount" && /^(?:.* )?an? \w+$/i.test(matched))
    return !/^ (?:of|or more)\b|^\W*$/i.test(after);
  return false;
}

function readForm(
  type: Form["type"] | "half" | "overHalf",
  text: string,
): Form {
  const prefix = new RegExp(`^${PREFIX}`, "i").exec(text)?.[0].trim() ?? "";
  switch (type) {
    case "adjective": {
      const rest = prefix ? text.slice(prefix.length + 1) : text;
      return {
        type,
        prefix,
        article: /^(?:an?|the) /i.exec(rest)?.[0].trim() ?? "",
        noun:
          /(vote|approval|agreement|support|consent|decision)$/i.exec(
            text,
          )?.[0] ?? "majority",
      };
    }
    case "everyMember":
      return { type, rest: text.replace(/^(?:all|every) (?:single )?/i, "") };
    case "everyone":
    case "adverb":
      return { type };
    default:
      return {
        type: "amount",
        prefix: type === "overHalf" ? "" : prefix,
        sign: text.includes("%"),
      };
  }
}

/** Every share the words name, in order. */
function namedShares(words: string): NamedShare[] {
  // One space for each kind of space, so places in the text still line up.
  const text = words.replace(/\s/g, " ");
  const found: NamedShare[] = [];
  for (const [type, source] of PATTERNS) {
    const pattern = new RegExp(source, "gi");
    for (let hit = pattern.exec(text); hit; hit = pattern.exec(text)) {
      const [matched] = hit;
      const start = hit.index;
      const end = start + matched.length;
      const before = text.slice(0, start);
      const after = text.slice(end);
      if (/[\w/-]$|\d[.,]$/.test(before)) continue;
      if (isAboutSomethingElse(type, matched, before, after)) continue;

      let level: number | null = 100;
      if (type === "half") level = null;
      else if (type === "overHalf") level = 51;
      else if (type === "adjective" || type === "amount") {
        const amount = amountFrom(matched);
        if (amount !== null && (amount > 1 || !Number.isFinite(amount)))
          continue;
        if (amount !== null) level = levelFromAmount(amount);
        else if (/majority/i.test(matched)) level = 51;
      }
      found.push({ start, end, level, form: readForm(type, matched) });
    }
  }
  found.sort((a, b) => a.start - b.start || b.end - a.end);
  const shares: NamedShare[] = [];
  for (const share of found) {
    const last = shares[shares.length - 1];
    if (!last || share.start >= last.end) shares.push(share);
  }
  // "A majority of two thirds" means the two thirds.
  return shares.filter((share, index) => {
    const next = shares[index + 1];
    return !(
      next &&
      share.form.type === "adjective" &&
      next.form.type === "amount" &&
      next.level !== 100 &&
      /^ of $/.test(text.slice(share.end, next.start))
    );
  });
}

export function readShare(words: string): ShareReading {
  if (words.trim().toLowerCase() === NO_SET_SHARE.toLowerCase())
    return { kind: "noSetShare" };
  const [first] = namedShares(words);
  if (!first) return { kind: "none" };
  return first.level === null
    ? { kind: "tooLow" }
    : { kind: "share", level: first.level };
}

function capitalized(words: string): string {
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function percentWords(level: number, sign = false): string {
  return sign ? `${level}%` : copy.percent.replace("{n}", String(level));
}

function amountWords(level: number, sign = false): string {
  if (level === 51) return copy.moreThanHalf;
  if (level === 67) return copy.twoThirds;
  if (level === 75) return copy.threeQuarters;
  if (level === 100) return copy.all;
  return percentWords(level, sign);
}

function atLeast(level: number, sign = false): string {
  const amount = amountWords(level, sign);
  return level === 51 || level === 100
    ? amount
    : copy.atLeast.replace("{share}", amount);
}

export function defaultConsensusWords(level: number): string {
  if (level === 0) return NO_SET_SHARE;
  return capitalized(copy.sentence.replace("{share}", atLeast(level)));
}

function adjectiveWords(
  form: Extract<Form, { type: "adjective" }>,
  level: number,
): string {
  let adjective = `${amountWords(level).replace(" ", "-")} `;
  if (level === 51) adjective = form.noun === "majority" ? "" : "majority ";
  else if (level === 100) adjective = "unanimous ";
  else if (level !== 67 && level !== 75) adjective = `${percentWords(level)} `;
  const noun = level === 100 && form.noun === "majority" ? "vote" : form.noun;

  let article = form.article.toLowerCase();
  if (article && article !== "the") article = /^8/.test(adjective) ? "an" : "a";
  const prefix = level === 51 || level === 100 ? "" : form.prefix;
  return [prefix, article, `${adjective}${noun}`].filter(Boolean).join(" ");
}

function amountInPlace(
  share: NamedShare,
  sign: boolean,
  prefix: string,
  level: number,
  after: string,
): string {
  // "More than half the members", but "two thirds of the members".
  const bareNoun =
    /^ (?:the|our|its|their|your|my|those|these|them|us)\b/i.test(after);
  const link = /^ who\b/i.test(after)
    ? share.level === 100
      ? " of those"
      : ""
    : bareNoun && level !== 51
      ? " of"
      : "";
  if (level === 100 && !link && !/^ of (?!all\b|every)/i.test(after))
    return percentWords(100, sign);
  if (level === 51 || level === 100) return `${amountWords(level)}${link}`;
  const amount = `${amountWords(level, sign)}${link}`;
  const hadNumber =
    share.level !== null && share.level !== 51 && share.level !== 100;
  if (!hadNumber) return copy.atLeast.replace("{share}", amount);
  return prefix ? `${prefix} ${amount}` : amount;
}

/** The words that take the place of `share`, to the given level. */
function shareWords(share: NamedShare, level: number, after: string): string {
  const { form } = share;
  switch (form.type) {
    case "adjective":
      // "A majority of the members" is an amount, not a kind of vote.
      return share.level === 51 && /^ of\b/i.test(after)
        ? amountInPlace(share, false, "", level, after)
        : adjectiveWords(form, level);
    case "adverb":
      return `by ${adjectiveWords({ type: "adjective", prefix: "", article: "a", noun: "majority" }, level)}`;
    case "everyone":
      return `${atLeast(level)} of everyone`;
    case "everyMember":
      return `${atLeast(level)} of ${form.rest.replace(/[a-z]+/gi, (word) => PLURAL[word.toLowerCase()] ?? word)}`;
    default:
      return amountInPlace(share, form.sign, form.prefix, level, after);
  }
}

function replaceShare(words: string, share: NamedShare, level: number): string {
  const after = words.slice(share.end);
  const next = shareWords(share, level, after.replace(/\s/g, " "));
  const before = words.slice(0, share.start);
  const first = words.charAt(share.start);
  const isCapital =
    /[A-Z]/.test(first) ||
    (/[^a-z]/.test(first) && /(?:^|[.!?\n])\s*$/.test(before));
  return `${before}${isCapital ? capitalized(next) : next}${after}`;
}

/**
 * The same words with their share moved to `level`. Words that name no share
 * keep all they say and get a sentence that does.
 */
export function wordsWithShare(words: string, level: number): string {
  const reading = readShare(words);
  if (reading.kind === "share" && reading.level === level) return words;
  const trimmed = words.trim();
  if (level === 0 || trimmed === "" || reading.kind === "noSetShare")
    return defaultConsensusWords(level);
  if (reading.kind === "none") {
    const stop = /[.!?:]$/.test(trimmed) ? "" : ".";
    return `${trimmed}${stop} ${defaultConsensusWords(level)}.`;
  }
  return replaceShare(words, namedShares(words)[0], level);
}

/**
 * A card's steps with its own share moved. A share at another level is about
 * another question, such as a vote to change the Rule, and stays.
 */
export function stepsWithShare(
  steps: string,
  fromLevel: number,
  toLevel: number,
): string {
  if (fromLevel === toLevel || fromLevel === 0 || toLevel === 0) return steps;
  return namedShares(steps)
    .filter(
      ({ level, form }) =>
        level === fromLevel &&
        // Steps say "every member" about who is told as much as who votes.
        form.type !== "everyone" &&
        form.type !== "everyMember",
    )
    .reverse()
    .reduce((text, share) => replaceShare(text, share, toLevel), steps);
}

/** Yes votes that reach `level` when `people` vote. */
export function yesVotesNeeded(level: number, people: number): number {
  if (level === 51) return Math.floor(people / 2) + 1;
  if (level === 67) return Math.ceil((people * 2) / 3);
  return Math.ceil((people * level) / 100);
}

/** Where silence counts as a yes, how many objections stop a proposal. */
export function objectionsThatStop(level: number, people: number): number {
  return people - yesVotesNeeded(level, people) + 1;
}

/** The next stop up or down. A level between two stops goes to its neighbor. */
export function nextStop(
  level: number,
  direction: 1 | -1,
  stops: readonly number[] = CONSENSUS_STOPS,
): number {
  if (level === 0) return direction === 1 ? stops[0] : 0;
  return direction === 1
    ? (stops.find((stop) => stop > level) ?? stops[stops.length - 1])
    : ([...stops].reverse().find((stop) => stop < level) ?? stops[0]);
}

/** How far along the arc a level sits, from 0 (more than half) to 1 (everyone). */
export function arcPosition(level: number): number {
  return level <= 51 ? 0 : (level - 50) / 50;
}

export function nearestStop(position: number): number {
  return CONSENSUS_STOPS.reduce((best, stop) =>
    Math.abs(arcPosition(stop) - position) <
    Math.abs(arcPosition(best) - position)
      ? stop
      : best,
  );
}
