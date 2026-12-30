import { Prisma, type PrismaClient } from "@prisma/client";
import { logger } from "../../logger";
import { deleteDiskFilesForUploadIds } from "./deleteUploadedFiles";
import { isNamedNowhere } from "./namedNowhere";
import { lockUploads } from "./uploadsLock";

/** A delete can wait behind a save, and a save behind a delete. */
const WAIT = { timeout: 15_000 };

/**
 * Deleting a Rule or a draft takes its files' rows along, and nothing else
 * leads to a file that could not be deleted. Without owner, draft and Rule the
 * daily cleanup finds the row and tries again.
 *
 * Lock the Rule, draft or account first: a file linked between this and the
 * delete would lose its row. Call {@link deleteFreedFiles} with the result once
 * the delete is final.
 */
export async function letGoOfFiles(
  tx: Prisma.TransactionClient,
  files: Prisma.Sql,
): Promise<string[]> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    UPDATE "Upload" SET "userId" = NULL, "draftId" = NULL, "ruleId" = NULL
    WHERE ${files} RETURNING "id"`;
  return rows.map((row) => row.id);
}

/** Never throws: the Rule or account is gone already, so the person is done. */
export async function deleteFreedFiles(
  db: Pick<PrismaClient, "$transaction">,
  ids: string[],
): Promise<void> {
  if (ids.length === 0) return;
  try {
    await db.$transaction(async (tx) => {
      await lockUploads(tx);
      // Another Rule or draft can have taken a file since the commit, and a
      // copy of a Rule can show one that was never linked to it.
      const free = await tx.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "Upload"
        WHERE "id" = ANY(${ids}) AND "draftId" IS NULL AND "ruleId" IS NULL
          AND ${isNamedNowhere}`;
      const gone = await deleteDiskFilesForUploadIds(free.map((row) => row.id));
      await tx.upload.deleteMany({ where: { id: { in: gone } } });
    }, WAIT);
  } catch (err) {
    logger.warn("[uploads] files left for the daily cleanup", ids, err);
  }
}
