import { unlink } from "node:fs/promises";
import type { Prisma } from "@prisma/client";
import { logger } from "../../logger";
import { uploadIdsStillNamed } from "./namedUploads";
import { resolveUploadedFileById } from "./resolveUploadedFile";

async function unlinkResolved(id: string): Promise<void> {
  const resolved = await resolveUploadedFileById(id);
  if (!resolved) return;
  try {
    await unlink(resolved.absolutePath);
  } catch (err) {
    logger.warn("[uploads] failed to unlink file", id, err);
  }
}

export async function deleteDiskFilesForUploadIds(
  ids: string[],
): Promise<void> {
  const unique = [...new Set(ids)];
  for (const id of unique) {
    await unlinkResolved(id);
  }
}

/**
 * Lets go of the files whose Rule, draft or account is about to be deleted, so
 * that a delete that fails loses no picture. Call {@link deleteUnlinkedUploads}
 * with the result once the delete is final. The daily cleanup finds the files
 * if that never happens.
 */
export async function unlinkUploads(
  tx: Prisma.TransactionClient,
  where: Prisma.UploadWhereInput,
): Promise<string[]> {
  const rows = await tx.upload.findMany({ where, select: { id: true } });
  const ids = rows.map((row) => row.id);
  if (ids.length > 0) {
    await tx.upload.updateMany({
      where: { id: { in: ids } },
      data: { ruleId: null, draftId: null },
    });
  }
  return ids;
}

export async function deleteUnlinkedUploads(
  db: Pick<Prisma.TransactionClient, "upload" | "$queryRaw">,
  ids: string[],
): Promise<void> {
  if (ids.length === 0) return;
  try {
    const named = await uploadIdsStillNamed(db, ids);
    const rows = await db.upload.findMany({
      where: {
        id: { in: ids.filter((id) => !named.has(id)) },
        ruleId: null,
        draftId: null,
      },
      select: { id: true },
    });
    const unused = rows.map((row) => row.id);
    await deleteDiskFilesForUploadIds(unused);
    await db.upload.deleteMany({ where: { id: { in: unused } } });
  } catch (err) {
    logger.warn("[uploads] files left for the daily cleanup", err);
  }
}
