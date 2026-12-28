import { unlink } from "node:fs/promises";
import path from "node:path";
import { logger } from "../../logger";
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
