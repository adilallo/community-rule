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
