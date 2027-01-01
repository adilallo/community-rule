import { isDatabaseConfigured } from "./env";
import {
  findNewestGuestRule,
  snapshotGuestClaimHashesFromCookie,
  type PendingGuestRule,
} from "./guestRuleClaim";
import { getNavAuthAccountId, NAV_AUTH_LIMIT_MS } from "./navAuth";

async function findWithinLimit(
  hashes: string[],
): Promise<PendingGuestRule | null | undefined> {
  let limit: ReturnType<typeof setTimeout> | undefined;
  const tooLong = new Promise<undefined>((resolve) => {
    limit = setTimeout(() => resolve(undefined), NAV_AUTH_LIMIT_MS);
  });
  try {
    return await Promise.race([findNewestGuestRule(hashes), tooLong]);
  } catch {
    return undefined;
  } finally {
    clearTimeout(limit);
  }
}

/**
 * The Rule finished last by someone who is not logged in, `null` when there is
 * none, and `undefined` when that could not be found out in time.
 */
export async function findRuleInThisBrowser(): Promise<
  PendingGuestRule | null | undefined
> {
  const hashes = await snapshotGuestClaimHashesFromCookie();
  if (hashes.length === 0) return null;
  if (!isDatabaseConfigured()) return undefined;
  const [accountId, rule] = await Promise.all([
    getNavAuthAccountId(),
    findWithinLimit(hashes),
  ]);
  if (accountId === undefined) return undefined;
  return accountId === null ? rule : null;
}

/**
 * The same for Home, which shows nothing when it is unknown. Home waits for
 * this, so the page does not move later, but no longer than the header's own
 * limit.
 */
export async function loadRuleInThisBrowser(): Promise<PendingGuestRule | null> {
  return (await findRuleInThisBrowser()) ?? null;
}
