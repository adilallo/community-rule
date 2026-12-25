/** Where the words live, both in the draft and in the Rule's stored document. */
export const HOW_TO_SUGGEST_CHANGES_KEY = "howToSuggestChanges";

export const HOW_TO_SUGGEST_CHANGES_MAX = 200;

/** They turn the text after them around, in the email and in the banner. */
export const DIRECTION_OVERRIDES = /[‪-‮⁦-⁩]/g;

/** Typed words that can stand inside a sentence of ours. */
export function onOneLine(value: string): string {
  return value
    .replace(DIRECTION_OVERRIDES, "")
    .replace(/[\s\p{Cc}]+/gu, " ")
    .trim();
}

/**
 * One line of text, or `""`. Anyone can send any document to the server, so
 * readers go through this too, not only the field.
 */
export function tidyHowToSuggestChanges(value: unknown): string {
  if (typeof value !== "string") return "";
  return onOneLine(value)
    .slice(0, HOW_TO_SUGGEST_CHANGES_MAX)
    .replace(/[\uD800-\uDBFF]$/, "")
    .trim();
}

/** The stored words as a sentence, or `""` when the community wrote none. */
export function howToSuggestChangesSentence(document: unknown): string {
  if (!document || typeof document !== "object") return "";
  const words = tidyHowToSuggestChanges(
    (document as Record<string, unknown>)[HOW_TO_SUGGEST_CHANGES_KEY],
  );
  return words === "" || /[.!?…]["'”’)]*$/.test(words) ? words : `${words}.`;
}

export function withoutHowToSuggestChanges<T>(document: T): T {
  if (
    !document ||
    typeof document !== "object" ||
    !(HOW_TO_SUGGEST_CHANGES_KEY in document)
  ) {
    return document;
  }
  const copy = { ...document } as Record<string, unknown>;
  delete copy[HOW_TO_SUGGEST_CHANGES_KEY];
  return copy as T;
}
