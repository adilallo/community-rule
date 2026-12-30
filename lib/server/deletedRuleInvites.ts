import type { Prisma } from "@prisma/client";
import { isWholeLinkToken } from "../create/confirmLinkPaths";
import { getSessionPepper } from "./env";
import { hashSessionToken } from "./hash";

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
  const rows = await tx.ruleStakeholder.findMany({
    where: { AND: [where, { inviteTokenHash: { not: null } }] },
    select: {
      inviteTokenHash: true,
      rule: { select: { deletingSince: true } },
    },
  });
  const now = new Date();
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

/**
 * Whether no new link can come because the Rule was deleted, also while people
 * still wait for their PDF. Depends on the link alone, never on an address, so
 * only someone who was sent the invitation can learn it.
 */
export async function isInviteToDeletedRule(
  db: Pick<Prisma.TransactionClient, "deletedRuleInvite" | "ruleStakeholder">,
  token: string,
): Promise<boolean> {
  if (!isWholeLinkToken(token)) return false;
  const tokenHash = hashSessionToken(token, getSessionPepper());
  const waiting = await db.ruleStakeholder.count({
    where: {
      inviteTokenHash: tokenHash,
      rule: { deletingSince: { not: null } },
    },
  });
  // Second, or a row that goes between the two reads would be in neither.
  return (
    waiting > 0 ||
    (await db.deletedRuleInvite.count({ where: { tokenHash } })) > 0
  );
}
