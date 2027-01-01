"use client";

import {
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { ruleEditHasChanges } from "../../../../lib/create/beginEditingPublishedRule";
import { createFlowStateHasProgress } from "../../../../lib/create/draftHydrationUtils";
import type { StoredLastPublishedRule } from "../../../../lib/create/lastPublishedRule";
import messages from "../../../../messages/en/createFlow";
import { isPlainClick } from "../../../../lib/isPlainClick";
import type { AsyncConfirmOptions } from "../../../hooks/useAsyncConfirm";
import { useBeforeUnloadGuard } from "../../../hooks/useBeforeUnloadGuard";
import { useCreateFlow } from "../context/CreateFlowContext";
import { useShownAccountId } from "../context/ShownAccountContext";
import type { CreateFlowState } from "../types";
import { createFlowStepPath } from "../utils/createFlowPaths";
import { deleteSavedDraft } from "../utils/deleteSavedDraft";
import { clearCardWordsOf, hasCardWordsOf } from "../utils/openCardStorage";
import {
  openInPlaceOfDialog,
  useCreateFlowDialogHistory,
} from "./useCreateFlowDialogHistory";

function ruleIdOf(state: CreateFlowState): string {
  return state.editingPublishedRuleId?.trim() ?? "";
}

/**
 * Leaving Edit your Rule. With changes that are not saved, Cancel, the logo,
 * the browser's Back and a closed tab ask first. Leaving drops the changes.
 *
 * @param isEditPage Only this page asks. Elsewhere `cancelEdit` leaves at once.
 * @param isOnlyCopy The browser does not keep the changes on this page, so the
 * logo asks on every page.
 * @param isSaving Leaving does not stop a save, so Back and the logo do not ask.
 * @param isClosed The Rule cannot be opened any more. The changes can become a
 * new draft there, whose page must not find an entry for Back in its way.
 * @param rule The finished Rule this browser holds, to compare the edit with.
 * @param onDrop Called right before the edit is dropped, so the page is not
 * filled again before the next one opens.
 *
 * @example
 * const { cancelEdit, onLogoClick } = useLeaveEditRule({
 *   isEditPage, isOnlyCopy, isSaving, isClosed, rule, router, requestConfirm,
 *   onDrop,
 * });
 */
export function useLeaveEditRule({
  isEditPage,
  isOnlyCopy,
  isSaving,
  isClosed,
  rule,
  router,
  requestConfirm,
  onDrop,
}: {
  isEditPage: boolean;
  isOnlyCopy: boolean;
  isSaving: boolean;
  isClosed: boolean;
  rule: StoredLastPublishedRule | null | undefined;
  router: {
    push: (_href: string) => void;
    replace: (_href: string) => void;
  };
  requestConfirm: (_options: AsyncConfirmOptions) => Promise<boolean>;
  onDrop: () => void;
}): {
  cancelEdit: () => void;
  onLogoClick: (_event: MouseEvent<HTMLAnchorElement>) => void;
} {
  const { state, clearState } = useCreateFlow();
  const userId = useShownAccountId();
  const editingId = ruleIdOf(state);
  // Saving and leaving make the edit equal to the Rule, or empty, before the
  // next page opens. The answer has to stand until then: dropping the entry for
  // Back at that moment would undo the navigation.
  // The same goes for a different draft that another tab put here: the page
  // is then on its way to the finished Rule.
  const isSettled =
    isSaving || !editingId || !createFlowStateHasProgress(state);
  /** `null` while there is no Rule to compare with. */
  const compared = useMemo(() => {
    if (!isEditPage || isSettled) return false;
    return rule?.id === editingId ? ruleEditHasChanges(state, rule) : null;
  }, [isEditPage, isSettled, rule, editingId, state]);
  const [lastAnswer, setLastAnswer] = useState<boolean | null>(false);
  const hasChanges = isEditPage && isSettled ? lastAnswer : compared;
  if (hasChanges !== lastAnswer) setLastAnswer(hasChanges);

  const stateRef = useRef(state);
  useLayoutEffect(() => {
    stateRef.current = state;
  }, [state]);

  /**
   * Another tab can have put a different draft here, and that one stays. So do
   * words kept on the cards of other Rules and drafts: the question names only
   * this Rule.
   */
  const dropEdit = (ruleId: string) => {
    onDrop();
    if (!ruleId) return;
    clearCardWordsOf(ruleId);
    const now = stateRef.current;
    if (ruleIdOf(now) !== ruleId) return;
    // Left on the account, Profile would offer the changes again.
    if (now.serverDraftRevision) {
      void deleteSavedDraft(now.serverDraftRevision, userId);
    }
    clearState();
  };

  const leaveFor = async (href: string, mustAsk = false) => {
    // Words kept on this Rule's closed cards are not in the edit. Leaving
    // clears them too.
    if (
      editingId &&
      (mustAsk || hasChanges !== false || hasCardWordsOf(editingId))
    ) {
      const { leaveEdit } = messages.draftQuestion;
      const mayLeave = await requestConfirm({
        title: leaveEdit.title,
        description: leaveEdit.description,
        proceedText: leaveEdit.proceed,
        cancelText: leaveEdit.keep,
        keepLast: true,
      });
      if (!mayLeave) return;
    }
    dropEdit(editingId);
    openInPlaceOfDialog(router, href);
  };
  const cancelEdit = () => void leaveFor(createFlowStepPath("completed"));

  // Not awaited: the entry has to be back while the question is open, or a
  // second press on Back would leave the page under it.
  useCreateFlowDialogHistory(hasChanges === true && !isClosed, () => {
    if (!isSaving) cancelEdit();
  });
  useBeforeUnloadGuard(hasChanges === true && editingId !== "");

  return {
    cancelEdit,
    onLogoClick: (event) => {
      const mayLoseChanges = hasChanges !== false || isOnlyCopy;
      if (!editingId || !mayLoseChanges || isSaving || !isPlainClick(event)) {
        return;
      }
      event.preventDefault();
      void leaveFor("/", isOnlyCopy);
    },
  };
}
