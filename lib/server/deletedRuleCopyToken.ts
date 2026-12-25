import { createHmac, timingSafeEqual } from "node:crypto";

/** The copy's own `expiresAt` ends the link, so the token carries no date. */
export function deletedRuleCopyToken(copyId: string, pepper: string): string {
  return createHmac("sha256", pepper)
    .update(`deleted-rule-copy:${copyId}`)
    .digest("base64url");
}

export function deletedRuleCopyTokenMatches(
  copyId: string,
  token: string,
  pepper: string,
): boolean {
  const expected = Buffer.from(deletedRuleCopyToken(copyId, pepper));
  const actual = Buffer.from(token);
  return (
    expected.length === actual.length && timingSafeEqual(expected, actual)
  );
}
