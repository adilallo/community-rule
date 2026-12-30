import {
  draftCopyNow,
  withDraftCopy,
} from "../../../../lib/create/draftAccount";
import { sameCreateFlowDraftSnapshot } from "../../../../lib/create/draftHydrationUtils";
import { createFlowStateHasAnswers } from "../../../../lib/create/finishedAnswers";
import type { CreateFlowState } from "../types";
import {
  clearAnonymousCreateFlowStorage,
  readAnonymousCreateFlowState,
} from "./anonymousDraftStorage";
import { clearCoreValueDetailsLocalStorage } from "./coreValueDetailsLocalStorage";
import { clearCardWordsOf } from "./openCardStorage";

/**
 * Wipe the anonymous in-progress create-flow draft from `localStorage` (both
 * the main `create-flow-anonymous` blob and the separate core-value details
 * key), but not the words kept on cards. Clearing *before* `router.push` means
 * `CreateFlowProvider` can read empty storage on mount.
 *
 * For marketing/profile “new rule” entry that should also remove the signed-in
 * server draft when backend sync is on, use {@link prepareFreshCreateFlowEntry}.
 *
 * This helper only touches `localStorage`; it does **not** `DELETE /api/drafts/me`.
 */
export function clearCreateFlowPersistedDrafts(): void {
  // Once the draft is out, a page that opened none would name another copy.
  withDraftCopy(draftCopyNow(), () => {
    clearAnonymousCreateFlowStorage();
    clearCoreValueDetailsLocalStorage();
  });
}

/**
 * Call after `saved` is deleted from the account, or this browser would bring
 * it back. Another draft that was only ever written here stays: nobody was
 * asked about it.
 */
export function clearBrowserCopyOfDraft(saved: CreateFlowState): void {
  withDraftCopy(draftCopyNow(), () => clearCopyOfDraft(saved));
}

function clearCopyOfDraft(saved: CreateFlowState): void {
  const local = readAnonymousCreateFlowState();
  const isCopy =
    (local.serverDraftRevision !== undefined &&
      local.serverDraftRevision === saved.serverDraftRevision) ||
    sameCreateFlowDraftSnapshot(local, saved);
  if (isCopy || !createFlowStateHasAnswers(local)) {
    clearCreateFlowPersistedDrafts();
    clearCardWordsOf(local.editingPublishedRuleId);
  }
}
