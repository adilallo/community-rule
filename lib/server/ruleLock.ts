import type { Prisma, PrismaClient } from "@prisma/client";

/** Prisma ends a transaction after 5 seconds unless told otherwise. */
export const RULE_LOCK_TRANSACTION = {
  timeout: 30_000,
  maxWait: 10_000,
} as const;

export type LockedRule = { userId: string | null; deletingSince: Date | null };

/**
 * Every change to a Rule's invitations goes through here. While a Rule is being
 * deleted its invitations are the list of people who still wait for the PDF, so
 * a change based on an earlier read could drop someone or add someone.
 * `change` gets the Rule as it is now and has to check it again. `null` means
 * the Rule, or the account in `linkedUserId`, is gone.
 *
 * Deleting takes the same locks in the same order: account, Rule, invitation.
 * Writing an account's id into an invitation locks that account, so name it in
 * `linkedUserId` or the two can block each other. Send no mail in `change`.
 */
export async function changeInvitations<T>(
  db: Pick<PrismaClient, "$transaction">,
  ruleId: string,
  change: (_tx: Prisma.TransactionClient, _rule: LockedRule) => Promise<T>,
  { linkedUserId }: { linkedUserId?: string } = {},
): Promise<T | null> {
  return db.$transaction(async (tx) => {
    if (linkedUserId) {
      const accounts = await tx.$queryRaw<
        { id: string }[]
      >`SELECT "id" FROM "User" WHERE "id" = ${linkedUserId} FOR KEY SHARE`;
      if (accounts.length === 0) return null;
    }
    const [rule] = await tx.$queryRaw<
      LockedRule[]
    >`SELECT "userId", "deletingSince" FROM "PublishedRule" WHERE "id" = ${ruleId} FOR UPDATE`;
    return rule ? change(tx, rule) : null;
  }, RULE_LOCK_TRANSACTION);
}

/**
 * For an account that has just changed its address: PDFs it still waits for go
 * to the new one at once, without the refusals of the old one. Call it after
 * the change, in the same transaction, so the account is locked first.
 */
export async function restartCopies(
  tx: Prisma.TransactionClient,
  userId: string,
): Promise<void> {
  const rules = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "PublishedRule"
    WHERE "deletingSince" IS NOT NULL AND "id" IN (
      SELECT "ruleId" FROM "RuleStakeholder" WHERE "userId" = ${userId}
    )
    ORDER BY "id" FOR UPDATE`;
  await tx.ruleStakeholder.updateMany({
    where: { userId, ruleId: { in: rules.map((rule) => rule.id) } },
    data: {
      copyTries: 0,
      copyTryAt: null,
      copyRefusedSince: null,
      copyFailure: null,
    },
  });
}

/** For a change only the owner may make, and only until the Rule is deleted. */
export async function changeOwnInvitations<T>(
  db: PrismaClient,
  { ruleId, ownerId }: { ruleId: string; ownerId: string },
  change: (_tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T | null> {
  return changeInvitations<T | null>(
    db,
    ruleId,
    async (tx, rule) =>
      rule.userId === ownerId && !rule.deletingSince ? change(tx) : null,
    { linkedUserId: ownerId },
  );
}
