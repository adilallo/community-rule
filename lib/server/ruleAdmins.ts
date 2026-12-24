import { getRuleAdminEmails } from "./env";
import type { SessionUser } from "./session";

/**
 * The one check for named-admin rights. An invitation email can be forwarded,
 * so a session that began from one has none, even for a listed address.
 */
export function isRuleAdmin(user: SessionUser | null): boolean {
  return user?.sessionKind === "login" && isRuleAdminEmail(user.email);
}

/**
 * Not enough on its own to grant anything: use {@link isRuleAdmin}. Exported
 * only until `app/(admin)/rule-counts/page.tsx` stops calling it.
 */
export function isRuleAdminEmail(email: string | null | undefined): boolean {
  if (typeof email !== "string") return false;
  const needle = email.trim().toLowerCase();
  if (needle.length === 0) return false;
  return getRuleAdminEmails().includes(needle);
}
