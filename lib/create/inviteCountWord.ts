const COUNT_WORDS = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
] as const;

/** Lowercase count for paste-result copy (`five`, or digits past ten). */
export function formatInviteCountWord(n: number): string {
  if (Number.isInteger(n) && n >= 0 && n <= 10) {
    return COUNT_WORDS[n] ?? String(n);
  }
  return String(n);
}
