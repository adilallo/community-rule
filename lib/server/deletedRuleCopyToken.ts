import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signs one mail's link. The end date is part of the link and not looked up:
 * everyone gets the same PDF, and a mail to one person must not move the date
 * another was promised. `endsAt` is in milliseconds.
 */
export function deletedRuleCopyToken(
  copyId: string,
  endsAt: number,
  pepper: string,
): string {
  return createHmac("sha256", pepper)
    .update(`deleted-rule-copy:${copyId}:${endsAt}`)
    .digest("base64url");
}

export function deletedRuleCopyTokenMatches(
  copyId: string,
  endsAt: number,
  token: string,
  pepper: string,
): boolean {
  const expected = Buffer.from(deletedRuleCopyToken(copyId, endsAt, pepper));
  const actual = Buffer.from(token);
  return (
    expected.length === actual.length && timingSafeEqual(expected, actual)
  );
}
