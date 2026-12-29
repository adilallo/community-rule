import { parsePublishedDocumentForCommunityRuleDisplay } from "./publishedDocumentToDisplaySections";
import { formatInviteCountWord } from "./parseInviteEmails";
import { RULE_SECTION_CATEGORY } from "./ruleSectionCategory";

const DESCRIPTION_MAX = 200;

/** Initials for the invite email disc when the group has no photo. */
export function communityInviteInitials(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0);
  if (words.length === 0) return "·";
  if (words.length === 1) {
    const word = words[0] ?? "";
    return word.slice(0, 2).toUpperCase();
  }
  const first = words[0]?.charAt(0) ?? "";
  const second = words[1]?.charAt(0) ?? "";
  return `${first}${second}`.toUpperCase();
}

/** Possessive for footer copy (`Share’s` / `Members’`). */
export function communityPossessive(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length === 0) return "this community’s";
  if (/s$/i.test(trimmed)) return `${trimmed}’`;
  return `${trimmed}’s`;
}

/** Community description on the invite card. A longer one ends after a whole word. */
export function clipCommunityInviteDescription(
  raw: string | null | undefined,
): string {
  const trimmed = typeof raw === "string" ? raw.trim() : "";
  if (trimmed.length <= DESCRIPTION_MAX) return trimmed;
  // One character more, to see whether the last word is whole.
  const words = trimmed.slice(0, DESCRIPTION_MAX + 1).replace(/\s+\S*$/, "");
  // One endless word is cut anyway, but never through the middle of an emoji.
  const cut = words.slice(0, DESCRIPTION_MAX).replace(/[\uD800-\uDBFF]$/, "");
  return `${cut.replace(/[\s.,;:]+$/, "")}…`;
}

/** Values vs method cards on a published Rule. */
export function inviteRuleValueAndCardCounts(document: unknown): {
  values: number;
  cards: number;
} {
  const sections = parsePublishedDocumentForCommunityRuleDisplay(document);
  let values = 0;
  let cards = 0;
  for (const section of sections) {
    const n = section.entries.length;
    if (section.categoryName === RULE_SECTION_CATEGORY.values) {
      values += n;
    } else {
      cards += n;
    }
  }
  return { values, cards };
}

/** Tag on the invite Rule card (`3 VALUES AND 6 AGREEMENTS`). */
export function inviteRuleCountsLabel(document: unknown): string {
  const { values, cards } = inviteRuleValueAndCardCounts(document);
  const valuePart = values === 1 ? "1 VALUE" : `${values} VALUES`;
  const agreementPart =
    cards === 1 ? "1 AGREEMENT" : `${cards} AGREEMENTS`;
  return `${valuePart} AND ${agreementPart}`;
}

function countsSentence(
  document: unknown,
  formatCount: (_n: number) => string,
): string {
  const { values, cards } = inviteRuleValueAndCardCounts(document);
  const valueNoun = values === 1 ? "value" : "values";
  const agreementNoun = cards === 1 ? "agreement" : "agreements";
  return `${formatCount(values)} ${valueNoun} and ${formatCount(cards)} ${agreementNoun}`;
}

/** Spoken counts for Make a copy (`three values and six agreements`). */
export function inviteRuleCountsSpoken(document: unknown): string {
  return countsSentence(document, formatInviteCountWord);
}

/** The same counts in digits (`3 values and 6 agreements`). */
export function inviteRuleCountsInDigits(document: unknown): string {
  return countsSentence(document, String);
}
