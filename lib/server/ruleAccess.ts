import { Prisma } from "@prisma/client";
import type { NextResponse } from "next/server";
import {
  canReadPublishedRule,
  isPrivilegedAdminRead,
  type PublishedRuleReadAccess,
  type RuleVisibility,
} from "../publishedRuleAccess";
import { logAdminRuleRead } from "./adminRuleReadLog";
import { browserHoldsClaimForHash } from "./guestRuleClaim";
import { forbidden, notFound } from "./responses";
import { isRuleAdmin } from "./ruleAdmins";
import type { SessionUser } from "./session";

/** Columns needed to decide who can read a Rule. */
export const RULE_READER_SELECT = {
  id: true,
  userId: true,
  claimTokenHash: true,
  visibility: true,
  deletingSince: true,
  stakeholders: { select: { email: true, userId: true } },
} as const;

export type RuleReaderRow = {
  id: string;
  userId: string | null;
  claimTokenHash: string | null;
  visibility: RuleVisibility;
  deletingSince?: Date | null;
  stakeholders: Array<{ email: string; userId: string | null }>;
};

/** Named admins lose a Rule when its owner deletes it, like its owner does. */
export function hasAdminRights(
  row: Pick<RuleReaderRow, "deletingSince">,
  user: SessionUser | null,
): boolean {
  return row.deletingSince == null && isRuleAdmin(user);
}

export async function ruleReadAccess(
  row: RuleReaderRow,
  user: SessionUser | null,
  viaShareSlug = false,
): Promise<PublishedRuleReadAccess> {
  // A Rule being deleted is open to whoever still gets its PDF, and an
  // accepted invitation is its account's alone. See `copyAddress`.
  const openByAddress = row.stakeholders.filter(
    (s) => row.deletingSince == null || s.userId === null,
  );
  return {
    visibility: row.visibility,
    viaShareSlug,
    userId: user?.id ?? null,
    ownerUserId: row.userId,
    viewerEmail: user?.email.trim().toLowerCase() ?? null,
    invitedEmails: openByAddress.map((s) => s.email.toLowerCase()),
    invitedUserIds: row.stakeholders
      .map((s) => s.userId)
      .filter((id): id is string => typeof id === "string" && id.length > 0),
    isAdmin: hasAdminRights(row, user),
    holdsGuestClaim: await browserHoldsClaimForHash(row.claimTokenHash),
  };
}

/**
 * Call once per request that hands Rule content to a named admin or lets one
 * change the Rule. See {@link isPrivilegedAdminRead} for `usedAdminRights`.
 * Throws when the visit cannot be logged; see {@link logAdminRuleRead}.
 */
export async function logPrivilegedRuleRead(
  ruleId: string,
  access: PublishedRuleReadAccess,
  path: string,
  usedAdminRights = false,
  db?: Prisma.TransactionClient,
): Promise<void> {
  if (!isPrivilegedAdminRead(access, usedAdminRights) || !access.viewerEmail) {
    return;
  }
  await logAdminRuleRead({
    ruleId,
    adminEmail: access.viewerEmail,
    adminUserId: access.userId,
    path,
    db,
  });
}

/**
 * For a write with `deletingSince: null` in its `where`: runs it, and gives
 * `null` when the Rule was deleted after the request read it. Without that,
 * the change would be missing from the PDF the invited people get.
 */
export async function writeUnlessDeleted<T>(
  write: () => Promise<T>,
): Promise<T | null> {
  try {
    return await write();
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2025"
    ) {
      return null;
    }
    throw err;
  }
}

/**
 * Refuse a signed-in person who may not do this to the Rule. A 403 confirms
 * the Rule exists, so only people who can already read it get one.
 */
export async function refuseRuleRequest(
  row: RuleReaderRow,
  user: SessionUser,
  message?: string,
): Promise<NextResponse> {
  return canReadPublishedRule(await ruleReadAccess(row, user))
    ? forbidden(message)
    : notFound();
}
