import { createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";

export function sha256Hex(input: string): string {
  return createHash("sha256").update(input, "utf8").digest("hex");
}

export function hashSessionToken(token: string, pepper: string): string {
  return sha256Hex(`${pepper}:session:${token}`);
}

/** Guest-publish claim secret; prefix is distinct from session hashes. */
export function hashRuleClaimToken(token: string, pepper: string): string {
  return sha256Hex(`${pepper}:rule-claim:${token}`);
}

/**
 * The claim secret of a guest's Finish, the same for every press of one draft.
 * Keyed with the pepper, so nobody can work it out from the id alone.
 */
export function ruleClaimTokenForFinish(finishId: string, pepper: string): string {
  return hmacSha256Base64Url(`rule-finish:${finishId}`, pepper);
}

export function newSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

/** Compare secrets without leaking length or matching time. */
export function timingSafeEqualString(left: string, right: string): boolean {
  const leftHash = createHash("sha256").update(left, "utf8").digest();
  const rightHash = createHash("sha256").update(right, "utf8").digest();
  return timingSafeEqual(leftHash, rightHash);
}

/** True when `authorization` is `Bearer <token>`. */
export function bearerTokenMatches(
  authorization: string | null,
  token: string,
): boolean {
  const header = authorization ?? "";
  const provided = header.startsWith("Bearer ") ? header.slice(7) : header;
  return timingSafeEqualString(provided, token);
}

export function hmacSha256Base64Url(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload, "utf8").digest("base64url");
}
