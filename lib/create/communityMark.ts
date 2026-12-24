export const COMMUNITY_MARK_SHAPE_COUNT = 12;

/** Digits inside a keycap emoji, such as 1️⃣, are part of the picture. */
const KEYCAP_EMOJI = /[0-9]️?⃣/gu;

/** Some letterlike signs, such as ℹ, are both a letter and an emoji. */
const FIRST_LETTER_OR_NUMBER = /(?!\p{Extended_Pictographic})[\p{L}\p{N}]\p{M}*/u;

/**
 * Which of the twelve shapes stands for a community with no logo. Changing the
 * sum gives every existing community another shape.
 */
export function communityMarkShape(name: string): number {
  const sameName = name.normalize("NFC").trim().replace(/\s+/gu, " ").toLowerCase();
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(sameName)) {
    hash = Math.imul(hash ^ byte, 0x01000193) >>> 0;
  }
  return hash % COMMUNITY_MARK_SHAPE_COUNT;
}

/** The letter cut out of the shape. Empty when the name has none. */
export function communityMarkLetter(name: string): string {
  const letter =
    FIRST_LETTER_OR_NUMBER.exec(
      name.normalize("NFC").replace(KEYCAP_EMOJI, ""),
    )?.[0] ?? "";
  const capital = letter.toUpperCase();
  // The hole fits one letter, and ß turns into SS.
  return capital.length === letter.length ? capital : letter;
}
