import { unlink } from "node:fs/promises";
import path from "node:path";
import { logger } from "../../logger";
import { prisma } from "../db";
import { KNOWN_EXTENSIONS } from "./resolveUploadedFile";
import { isValidUploadFileId } from "./uploadConstants";
import { getUploadRootFromEnv, uploadRootProblem } from "./uploadRoot";

/** Only ENOENT proves that a file is not there. */
async function unlinkUpload(root: string, id: string): Promise<boolean> {
  if (!isValidUploadFileId(id)) {
    logger.warn("[uploads] not the id of a file", id);
    return false;
  }
  let gone = true;
  for (const ext of KNOWN_EXTENSIONS) {
    try {
      await unlink(path.join(root, `${id}${ext}`));
    } catch (err) {
      if ((err as { code?: string }).code === "ENOENT") continue;
      logger.warn("[uploads] failed to unlink file", id, err);
      gone = false;
    }
  }
  return gone;
}

/**
 * Returns the ids that have no file any more. Keep the row of every other one:
 * nothing else leads to its file.
 */
export async function deleteDiskFilesForUploadIds(
  ids: string[],
): Promise<string[]> {
  const unique = [...new Set(ids)];
  if (unique.length === 0) return [];
  const root = getUploadRootFromEnv();
  const problem = await uploadRootProblem();
  if (!root || problem) {
    logger.warn(`[uploads] no file deleted: ${problem}`, unique);
    return [];
  }
  const gone: string[] = [];
  for (const id of unique) {
    if (await unlinkUpload(root, id)) gone.push(id);
  }
  return gone;
}

export async function deleteUploadsForRule(ruleId: string): Promise<void> {
  const rows = await prisma.upload.findMany({
    where: { ruleId },
    select: { id: true },
  });
  await deleteDiskFilesForUploadIds(rows.map((r) => r.id));
}

export async function deleteUploadsForUser(userId: string): Promise<void> {
  const [ownedRules, draft, ownedUploads] = await Promise.all([
    prisma.publishedRule.findMany({
      where: { userId },
      select: { id: true },
    }),
    prisma.ruleDraft.findUnique({
      where: { userId },
      select: { id: true },
    }),
    prisma.upload.findMany({
      where: { userId },
      select: { id: true },
    }),
  ]);
  const ruleIds = ownedRules.map((r) => r.id);
  const [ruleUploads, draftUploads] = await Promise.all([
    ruleIds.length === 0
      ? Promise.resolve([] as Array<{ id: string }>)
      : prisma.upload.findMany({
          where: { ruleId: { in: ruleIds } },
          select: { id: true },
        }),
    draft
      ? prisma.upload.findMany({
          where: { draftId: draft.id },
          select: { id: true },
        })
      : Promise.resolve([] as Array<{ id: string }>),
  ]);
  const ids = [
    ...ownedUploads.map((r) => r.id),
    ...ruleUploads.map((r) => r.id),
    ...draftUploads.map((r) => r.id),
  ];
  await deleteDiskFilesForUploadIds(ids);
}
