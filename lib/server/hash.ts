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

/**
 * The id of the Rule that Finish saves. An account that claims the Rule clears
 * its claim secret, and the next press still has to find it. Rule ids are in
 * addresses, so it must not lead back to the finish id.
 */
export function ruleIdForFinish(finishId: string, pepper: string): string {
  return createHmac("sha256", pepper)
    .update(`rule-finish-row:${finishId}`, "utf8")
    .digest("hex")
    .slice(0, 32);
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
