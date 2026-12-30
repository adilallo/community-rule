import { deleteServerDraft } from "../../../../lib/create/api";

const DRAFT_DELETE_ATTEMPTS = 3;

/**
 * Its answers are in a finished Rule now, or the person dropped them. Left on
 * the account, the draft would open again from Profile and could be saved over
 * newer words. Only the save named by `revision` goes.
 */
export async function deleteSavedDraft(
  revision: string,
  userId: string | undefined,
): Promise<void> {
  for (let attempt = 0; attempt < DRAFT_DELETE_ATTEMPTS; attempt += 1) {
    if (await deleteServerDraft(revision, userId)) return;
  }
}
