import { getRuleAdminEmails } from "./env";

export function isRuleAdminEmail(email: string | null | undefined): boolean {
  if (typeof email !== "string") return false;
  const needle = email.trim().toLowerCase();
  if (needle.length === 0) return false;
  return getRuleAdminEmails().includes(needle);
}
