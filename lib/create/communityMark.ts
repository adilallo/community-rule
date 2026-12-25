import { COMMUNITY_MARK_SHAPES } from "./communityMarkShapes";

/** Of a mark 96 wide. The letter stands in the middle, in Inter Bold. */
export const COMMUNITY_MARK_SIZE = 96;
export const COMMUNITY_MARK_LETTER_SIZE = 42;
const LETTER_BASELINE = 64;
/** Arabic letters standing alone hang below the line. */
const HANGING_LETTER_BASELINE = 54;
const HANGING_LETTER = /\p{Script=Arabic}/u;

/** Digits inside a keycap emoji, such as 1️⃣, are part of the picture. */
const KEYCAP_EMOJI = /[0-9]️?⃣/gu;

/** Some letterlike signs, such as ℹ, are both a letter and an emoji. */
const FIRST_LETTER_OR_NUMBER =
  /(?!\p{Extended_Pictographic})[\p{L}\p{N}]\p{M}*/u;

/**
 * Which of the twelve shapes stands for a community with no logo. Changing the
 * sum gives every existing community another shape.
 */
export function communityMarkShape(name: string): number {
  const sameName = name
    .normalize("NFC")
    .trim()
    .replace(/\s+/gu, " ")
    .toLowerCase();
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(sameName)) {
    hash = Math.imul(hash ^ byte, 0x01000193) >>> 0;
  }
  return hash % COMMUNITY_MARK_SHAPES.length;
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

export type CommunityMarkDrawing = {
  /** SVG path data. */
  shape: string;
  letter: string;
  baseline: number;
};

/** What stands for a community with no logo: a shape with its first letter cut out. */
export function communityMark(name: string): CommunityMarkDrawing {
  const letter = communityMarkLetter(name);
  return {
    shape: COMMUNITY_MARK_SHAPES[communityMarkShape(name)],
    letter,
    baseline: HANGING_LETTER.test(letter)
      ? HANGING_LETTER_BASELINE
      : LETTER_BASELINE,
  };
}
