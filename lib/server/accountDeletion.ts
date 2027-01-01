import { Prisma, type PrismaClient } from "@prisma/client";
import { exportPdfFilename } from "../create/ruleExport";
import { logger } from "../logger";
import { startDeletedRuleCopies } from "./deletedRuleCopies";
import { rememberDeletedInvites } from "./deletedRuleInvites";
import { finishRuleDeletions } from "./finishRuleDeletions";
import { hasCopyAddress, loadInvitedReaders } from "./invitedReaders";
import { markRuleDeleting } from "./ruleDeletion";
import { RULE_LOCK_TRANSACTION } from "./ruleLock";
import { deleteFreedFiles, letGoOfFiles } from "./uploads/deleteWithFiles";

/**
 * Deletes an account and everything in it, all of it or nothing.
 *
 * A Rule with invited people is taken from the account and stays, without an
 * owner, until each of them has their PDF. The account does not wait for that,
 * nor for the PDFs: they are made one by one afterwards, because an account can
 * have many. This function is the only place that decides so.
 */
export async function deleteAccount(
  db: PrismaClient,
  { userId, origin }: { userId: string; origin: string },
): Promise<void> {
  const done = await db.$transaction(async (tx) => {
    // With the account locked no new Rule can be added to it, and its address
    // stays the one rows are found by below.
    const [owner] = await tx.$queryRaw<
      { id: string; email: string }[]
    >`SELECT "id", "email" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
    // Another request deleted the account first.
    if (!owner) return null;
    const drafts = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "RuleDraft" WHERE "userId" = ${userId} FOR UPDATE`;
    // Also other people's Rules with an invitation this delete changes: it
    // takes the account's id out of them, or the whole row further down.
    await tx.$queryRaw`
      SELECT "id" FROM "PublishedRule"
      WHERE "userId" = ${userId} OR "id" IN (
        SELECT "ruleId" FROM "RuleStakeholder"
        WHERE "userId" = ${userId}
          OR "invitedByUserId" = ${userId}
          OR "email" = ${owner.email}
      )
      ORDER BY "id" FOR UPDATE`;
    const rules = await tx.publishedRule.findMany({
      where: { userId },
      select: { id: true, title: true, updatedAt: true },
    });
    const waiting = await loadInvitedReaders(
      tx,
      rules.map((rule) => rule.id),
      owner,
    );
    const waitingIds = [...new Set(waiting.map((row) => row.ruleId))];
    for (const { id, title, updatedAt } of rules) {
      if (!waitingIds.includes(id)) continue;
      await markRuleDeleting(
        tx,
        {
          ruleId: id,
          updatedAt,
          title,
          filename: exportPdfFilename(title),
          pdf: null,
        },
        waiting.filter((row) => row.ruleId === id),
      );
    }

    // Somebody else's Rule this person was invited to and still waits for:
    // their address goes with the account.
    const ownRow = {
      rule: { deletingSince: { not: null } },
      ...hasCopyAddress(owner.email),
    };
    const left = await tx.ruleStakeholder.findMany({
      where: ownRow,
      select: { ruleId: true },
    });
    await tx.ruleStakeholder.deleteMany({ where: ownRow });

    const goneIds = rules
      .map((rule) => rule.id)
      .filter((id) => !waitingIds.includes(id));
    // A file on a Rule that stays keeps its place there.
    const uploads = await letGoOfFiles(
      tx,
      Prisma.sql`("userId" = ${userId} AND "ruleId" IS NULL)
        OR "draftId" = ANY(${drafts.map((row) => row.id)})
        OR "ruleId" = ANY(${goneIds})`,
    );
    await rememberDeletedInvites(tx, { ruleId: { in: goneIds } });
    await tx.magicLinkToken.deleteMany({ where: { email: owner.email } });
    await tx.user.delete({ where: { id: userId } });
    return { uploads, waitingIds, leftIds: left.map((row) => row.ruleId) };
  }, RULE_LOCK_TRANSACTION);
  if (!done) return;

  await deleteFreedFiles(db, done.uploads);
  startDeletedRuleCopies(db, done.waitingIds, origin);
  if (done.leftIds.length === 0) return;
  try {
    await finishRuleDeletions(db, done.leftIds);
  } catch (err) {
    // The account is gone, and an error would tell its owner that it is not.
    // The hourly job finishes these Rules.
    logger.error({
      scope: "deletedRuleCopies",
      message: err instanceof Error ? err.message : "failed",
    });
  }
}
