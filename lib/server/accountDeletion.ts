import { Prisma, type PrismaClient } from "@prisma/client";
import {
  finishRuleDeletions,
  startDeletedRuleCopies,
} from "./deletedRuleCopies";
import { loadInvitedReaders } from "./invitedReaders";
import {
  makeRuleCopies,
  markRuleDeleting,
  untilUnchanged,
} from "./ruleDeletion";
import { RULE_LOCK_TRANSACTION } from "./ruleLock";
import { deleteFreedFiles, letGoOfFiles } from "./uploads/deleteWithFiles";

type Outcome = { uploads: string[]; waitingIds: string[]; leftIds: string[] };

/** Another request deleted the account first. */
const GONE: Outcome = { uploads: [], waitingIds: [], leftIds: [] };

/**
 * Deletes an account and everything in it, all of it or nothing.
 *
 * A Rule with invited people is taken from the account and stays, without an
 * owner, until each of them has their PDF. The account does not wait for that.
 * This function is the only place that decides so. Throws with nothing changed
 * when one of the PDFs cannot be made.
 */
export async function deleteAccount(
  db: PrismaClient,
  { userId, origin }: { userId: string; origin: string },
): Promise<void> {
  const { uploads, waitingIds, leftIds } = await untilUnchanged<Outcome>(
    async () => {
      const owner = await db.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          rules: { select: { id: true } },
        },
      });
      if (!owner) return GONE;
      const readers = await loadInvitedReaders(
        db,
        owner.rules.map((rule) => rule.id),
        owner,
      );
      const copies = await makeRuleCopies(
        db,
        [...new Set(readers.map((reader) => reader.ruleId))],
        origin,
      );

      return db.$transaction(async (tx): Promise<Outcome | null> => {
        // With the account locked no new Rule can be added to it.
        const locked = await tx.$queryRaw<
          { email: string }[]
        >`SELECT "email" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
        if (locked.length === 0) return GONE;
        // Rows are found by address below, so an older one would miss some.
        if (locked[0]!.email !== owner.email) return null;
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
          select: { id: true, updatedAt: true },
        });
        const waiting = await loadInvitedReaders(
          tx,
          rules.map((rule) => rule.id),
          owner,
        );
        const waitingIds = [...new Set(waiting.map((row) => row.ruleId))];
        for (const { id, updatedAt } of rules) {
          if (!waitingIds.includes(id)) continue;
          const copy = copies.get(id);
          if (copy?.updatedAt.getTime() !== updatedAt.getTime()) return null;
        }

        for (const id of waitingIds) {
          await markRuleDeleting(
            tx,
            copies.get(id)!,
            waiting.filter((row) => row.ruleId === id),
          );
        }

        // Somebody else's Rule this person was invited to and still waits for:
        // their address goes with the account.
        const ownRow = {
          rule: { deletingSince: { not: null } },
          OR: [{ userId }, { email: owner.email }],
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
        await tx.user.delete({ where: { id: userId } });
        return {
          uploads,
          waitingIds,
          leftIds: left.map((row) => row.ruleId),
        };
      }, RULE_LOCK_TRANSACTION);
    },
  );

  await deleteFreedFiles(db, uploads);
  startDeletedRuleCopies(db, waitingIds, origin);
  if (leftIds.length > 0) await finishRuleDeletions(db, leftIds);
}
