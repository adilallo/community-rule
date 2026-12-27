import earlierWords from "../../data/create/customRule/_earlierWords.json";
import type { MethodFacetGroupKey } from "./removeMethodCardFromFacetSelection";
import { shortHash } from "./shortHash";

/*
 * Whole texts the library had before. A Rule can still hold them untouched, so
 * they count as the library's when saved words are compared. Only their hashes
 * ship: the texts are several times the size of a page's own code. When the
 * library changes a text, add the old one to `libraryBeforePlainWords.json` in
 * the test fixtures. The test then names the hash to add.
 */
const EARLIER_WORDS: ReadonlySet<string> = new Set(earlierWords);

/** The order of a scope list is not something the community wrote. */
function listKey(list: readonly unknown[]): string {
  return JSON.stringify([...list].sort());
}

export function earlierWordsHash(
  group: MethodFacetGroupKey | "coreValues",
  id: string,
  field: string,
  words: string | readonly unknown[],
): string {
  const text = typeof words === "string" ? words : listKey(words);
  return shortHash([group, id, field, text].join("/"));
}

export function isEarlierValueText(
  valueId: string | null,
  part: "meaning" | "signals",
  words: string,
): boolean {
  return (
    valueId !== null &&
    EARLIER_WORDS.has(earlierWordsHash("coreValues", valueId, part, words))
  );
}

/** `words` is a part's text, or the list of an agreement's ticked scopes. */
export function isEarlierAgreementText(
  group: MethodFacetGroupKey,
  cardId: string,
  field: string,
  words: unknown,
): boolean {
  // The ticked scopes are saved in a field of their own.
  const part = Array.isArray(words) ? "applicableScope" : field;
  return (
    (typeof words === "string" || Array.isArray(words)) &&
    EARLIER_WORDS.has(earlierWordsHash(group, cardId, part, words))
  );
}

/**
 * The sentences that named an agreement's own share before they were reworded.
 * A draft can still hold one, and it has to follow the share like today's.
 */
const EARLIER_SHARE_SENTENCES: Partial<Record<string, string>> = {
  "modified-consensus":
    "It passes with at least three quarters of the active members who vote.",
  "weighted-voting":
    "It passes with more than half of the weight cast, if holders of half of all weight take part, or a tenth when over a hundred members hold weight.",
  "general-meeting":
    "It decides by our other method for big decisions, or if there is none, by more than half of the active members who vote.",
  "emergency-decisions":
    "It passes with at least three quarters of the active members who vote, if at least two members and a quarter of active members vote.",
};

export function earlierShareSentences(cardId: string): string[] {
  const sentence = EARLIER_SHARE_SENTENCES[cardId];
  return sentence ? [sentence] : [];
}
