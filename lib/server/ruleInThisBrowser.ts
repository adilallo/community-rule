import { isDatabaseConfigured } from "./env";
import {
  findNewestGuestRule,
  snapshotGuestClaimHashesFromCookie,
  type PendingGuestRule,
} from "./guestRuleClaim";
import { getNavAuthAccountId, NAV_AUTH_LIMIT_MS } from "./navAuth";

async function findWithinLimit(
  hashes: string[],
): Promise<PendingGuestRule | null> {
  let limit: ReturnType<typeof setTimeout> | undefined;
  const tooLong = new Promise<null>((resolve) => {
    limit = setTimeout(() => resolve(null), NAV_AUTH_LIMIT_MS);
  });
  try {
    return await Promise.race([findNewestGuestRule(hashes), tooLong]);
  } catch {
    return null;
  } finally {
    clearTimeout(limit);
  }
}

/**
 * The finished Rule Home shows to someone who is not logged in. Null whenever
 * anything about it is unknown. Home waits for this, so the page does not move
 * later, but no longer than the header's own limit.
 */
export async function loadRuleInThisBrowser(): Promise<PendingGuestRule | null> {
  const hashes = await snapshotGuestClaimHashesFromCookie();
  if (hashes.length === 0 || !isDatabaseConfigured()) return null;
  const [accountId, rule] = await Promise.all([
    getNavAuthAccountId(),
    findWithinLimit(hashes),
  ]);
  return accountId === null ? rule : null;
}
