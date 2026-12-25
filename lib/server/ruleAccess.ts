import type { Prisma } from "@prisma/client";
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
  stakeholders: { select: { email: true, userId: true } },
} as const;

export type RuleReaderRow = {
  id: string;
  userId: string | null;
  claimTokenHash: string | null;
  visibility: RuleVisibility;
  stakeholders: Array<{ email: string; userId: string | null }>;
};

export async function ruleReadAccess(
  row: RuleReaderRow,
  user: SessionUser | null,
  viaShareSlug = false,
): Promise<PublishedRuleReadAccess> {
  return {
    visibility: row.visibility,
    viaShareSlug,
    userId: user?.id ?? null,
    ownerUserId: row.userId,
    viewerEmail: user?.email.trim().toLowerCase() ?? null,
    invitedEmails: row.stakeholders.map((s) => s.email.toLowerCase()),
    invitedUserIds: row.stakeholders
      .map((s) => s.userId)
      .filter((id): id is string => typeof id === "string" && id.length > 0),
    isAdmin: isRuleAdmin(user),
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
