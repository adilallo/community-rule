import {
  loadServerDraft,
  type LoadServerDraftResult,
} from "../../../../lib/create/api";
import { isBackendSyncEnabled } from "../../../../lib/create/backendSyncEnabled";
import { createFlowStateHasAnswers } from "../../../../lib/create/finishedAnswers";
import { draftTransferSettled } from "./draftTransferRun";

/** A slow server must not make a button look broken. */
const ACCOUNT_DRAFT_WAIT_MS = 3_000;

/**
 * The account's draft for a question asked on a button press. `draft` is null
 * when there is none, or when it holds no answers. `ok: false` means nobody
 * knows: ask nothing about that draft, and neither replace nor delete it.
 */
export async function readAccountDraft(
  userId?: string,
): Promise<LoadServerDraftResult> {
  if (!isBackendSyncEnabled()) return { ok: true, draft: null };
  const loaded = await Promise.race([
    // Read before a transfer has saved, the version to delete is the wrong one.
    draftTransferSettled().then(() => loadServerDraft(userId)),
    new Promise<LoadServerDraftResult>((resolve) => {
      window.setTimeout(() => resolve({ ok: false }), ACCOUNT_DRAFT_WAIT_MS);
    }),
  ]);
  if (!loaded.ok || !loaded.draft) return loaded;
  return createFlowStateHasAnswers(loaded.draft)
    ? loaded
    : { ok: true, draft: null };
}
