import { Prisma } from "@prisma/client";
import { logger } from "../../logger";
import { prisma } from "../db";
import { deleteDiskFilesForUploadIds } from "./deleteUploadedFiles";
import { lockUploads } from "./uploadsLock";

/** A delete can wait behind a save, and a save behind a delete. */
const WAIT = { timeout: 15_000 };

type FoundRow = { id: string };

/**
 * Deleting a Rule or a draft takes its files' rows along, and nothing else
 * leads to a file that could not be deleted. Without owner, draft and Rule the
 * daily cleanup finds the row and tries again.
 */
async function letGoOfFiles(
  tx: Prisma.TransactionClient,
  files: Prisma.Sql,
): Promise<string[]> {
  const rows = await tx.$queryRaw<FoundRow[]>`
    UPDATE "Upload" SET "userId" = NULL, "draftId" = NULL, "ruleId" = NULL
    WHERE ${files} RETURNING "id"`;
  return rows.map((row) => row.id);
}

/** Never throws: the Rule or account is gone already, so the person is done. */
async function deleteFiles(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  try {
    await prisma.$transaction(async (tx) => {
      await lockUploads(tx);
      // Another Rule or draft can have taken a file since the commit.
      const free = await tx.upload.findMany({
        where: { id: { in: ids }, draftId: null, ruleId: null },
        select: { id: true },
      });
      const gone = await deleteDiskFilesForUploadIds(free.map((row) => row.id));
      await tx.upload.deleteMany({ where: { id: { in: gone } } });
    }, WAIT);
  } catch (err) {
    logger.warn("[uploads] files left for the daily cleanup", ids, err);
  }
}

/**
 * The rows are locked first: a file linked between the two statements would
 * lose its row with the Rule.
 */
export async function deleteRuleWithFiles(ruleId: string): Promise<void> {
  const files = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`
      SELECT "id" FROM "PublishedRule" WHERE "id" = ${ruleId} FOR UPDATE`;
    const ids = await letGoOfFiles(tx, Prisma.sql`"ruleId" = ${ruleId}`);
    await tx.publishedRule.delete({ where: { id: ruleId } });
    return ids;
  }, WAIT);
  await deleteFiles(files);
}

/** Sessions, the draft and the Rules go with the account. */
export async function deleteAccountWithFiles(userId: string): Promise<void> {
  const files = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
    const drafts = await tx.$queryRaw<FoundRow[]>`
      SELECT "id" FROM "RuleDraft" WHERE "userId" = ${userId} FOR UPDATE`;
    const rules = await tx.$queryRaw<FoundRow[]>`
      SELECT "id" FROM "PublishedRule" WHERE "userId" = ${userId} FOR UPDATE`;
    const ids = await letGoOfFiles(
      tx,
      Prisma.sql`"userId" = ${userId}
        OR "draftId" = ANY(${drafts.map((row) => row.id)})
        OR "ruleId" = ANY(${rules.map((row) => row.id)})`,
    );
    await tx.user.delete({ where: { id: userId } });
    return ids;
  }, WAIT);
  await deleteFiles(files);
}
