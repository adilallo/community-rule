import type { Prisma, PrismaClient } from "@prisma/client";
import { isWholeLinkToken } from "../create/confirmLinkPaths";
import { DELETED_RULE_INVITE_RETENTION_MS } from "../privacyRetention";
import { getSessionPepper } from "./env";
import { hashSessionToken } from "./hash";
import { changeInvitations } from "./ruleLock";

/** For a Rule deleted before this, its link codes say nothing any more. */
function oldestKept(now: Date): Date {
  return new Date(now.getTime() - DELETED_RULE_INVITE_RETENTION_MS);
}

/**
 * Keeps the link codes of invitations that are about to go because their Rule
 * was deleted. Call it before the rows go, in the same transaction and with the
 * Rule locked. Not for a person the owner took off the list: their link says
 * nothing about the Rule.
 */
export async function rememberDeletedInvites(
  tx: Prisma.TransactionClient,
  where: Prisma.RuleStakeholderWhereInput,
): Promise<void> {
  const now = new Date();
  const rows = await tx.ruleStakeholder.findMany({
    where: {
      AND: [
        where,
        {
          inviteTokenHash: { not: null },
          rule: {
            OR: [
              { deletingSince: null },
              { deletingSince: { gte: oldestKept(now) } },
            ],
          },
        },
      ],
    },
    select: {
      inviteTokenHash: true,
      rule: { select: { deletingSince: true } },
    },
  });
  await tx.deletedRuleInvite.createMany({
    data: rows.map((row) => ({
      tokenHash: row.inviteTokenHash!,
      // The day of the deletion, however long this person waited for their PDF.
      deletedAt: row.rule.deletingSince ?? now,
    })),
    skipDuplicates: true,
  });
}

/** For when a Rule is deleted: {@link rememberDeletedInvites}, then the rows. */
export async function deleteInvitesOfDeletedRule(
  tx: Prisma.TransactionClient,
  where: Prisma.RuleStakeholderWhereInput,
): Promise<void> {
  await rememberDeletedInvites(tx, where);
  await tx.ruleStakeholder.deleteMany({ where });
}

const hasOldCode = (before: Date) => ({
  rule: { deletingSince: { lt: before } },
  inviteTokenHash: { not: null },
});

/** How many codes {@link forgetOldInviteCodes} would delete. */
export async function countOldInviteCodes(
  db: Pick<Prisma.TransactionClient, "deletedRuleInvite" | "ruleStakeholder">,
  now: Date,
): Promise<number> {
  const before = oldestKept(now);
  const kept = await db.deletedRuleInvite.count({
    where: { deletedAt: { lt: before } },
  });
  return kept + (await db.ruleStakeholder.count({ where: hasOldCode(before) }));
}

/**
 * For the daily job. Whoever still waits for their PDF stays on the list and
 * loses only the code. Gives how many codes went.
 */
export async function forgetOldInviteCodes(
  db: Pick<
    PrismaClient,
    "$transaction" | "deletedRuleInvite" | "publishedRule"
  >,
  now: Date,
): Promise<number> {
  const before = oldestKept(now);
  let { count } = await db.deletedRuleInvite.deleteMany({
    where: { deletedAt: { lt: before } },
  });
  const rules = await db.publishedRule.findMany({
    where: {
      deletingSince: { lt: before },
      stakeholders: { some: { inviteTokenHash: { not: null } } },
    },
    select: { id: true },
  });
  for (const { id } of rules) {
    const cleared = await changeInvitations(db, id, (tx) =>
      tx.ruleStakeholder.updateMany({
        where: { ruleId: id, ...hasOldCode(before) },
        data: { inviteTokenHash: null },
      }),
    );
    count += cleared?.count ?? 0;
  }
  return count;
}

/**
 * Whether no new link can come because the Rule was deleted in the last 30
 * days, also while people still wait for their PDF. Depends on the link alone,
 * never on an address, so only someone who was sent the invitation can learn it.
 */
export async function isInviteToDeletedRule(
  db: Pick<Prisma.TransactionClient, "deletedRuleInvite" | "ruleStakeholder">,
  token: string,
): Promise<boolean> {
  if (!isWholeLinkToken(token)) return false;
  const tokenHash = hashSessionToken(token, getSessionPepper());
  // The daily job can be a day behind.
  const since = oldestKept(new Date());
  const waiting = await db.ruleStakeholder.count({
    where: {
      inviteTokenHash: tokenHash,
      rule: { deletingSince: { gte: since } },
    },
  });
  // Second, or a row that goes between the two reads would be in neither.
  return (
    waiting > 0 ||
    (await db.deletedRuleInvite.count({
      where: { tokenHash, deletedAt: { gte: since } },
    })) > 0
  );
}
