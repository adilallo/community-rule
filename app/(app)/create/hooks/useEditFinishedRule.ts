"use client";

import { useCallback } from "react";
import type { AsyncConfirmOptions } from "../../../hooks/useAsyncConfirm";
import { useMessages } from "../../../contexts/MessagesContext";
import {
  createFlowStateForEditingPublishedRule,
  publishedRuleEditWouldReplaceDraft,
} from "../../../../lib/create/beginEditingPublishedRule";
import { readLastPublishedRule } from "../../../../lib/create/lastPublishedRule";
import { useCreateFlow } from "../context/CreateFlowContext";

/**
 * Loads the finished Rule into the wizard, asking first when that would
 * replace another draft. `"invite"` asks in the words of Invite your members.
 *
 * @returns a function that resolves false when nothing was loaded, so the
 * caller must stay on the page.
 */
export function useEditFinishedRule(
  requestConfirm: (_options: AsyncConfirmOptions) => Promise<boolean>,
) {
  const { state, replaceState } = useCreateFlow();
  const { topNav } = useMessages().create;

  return useCallback(
    async (purpose: "edit" | "invite" = "edit"): Promise<boolean> => {
      const last = readLastPublishedRule();
      if (!last) return false;
      if (publishedRuleEditWouldReplaceDraft(state, last)) {
        const agreed = await requestConfirm({
          title: topNav.editReplaceDraftTitle,
          description:
            purpose === "invite"
              ? topNav.inviteReplaceDraftDescription
              : topNav.editReplaceDraftDescription,
          proceedText:
            purpose === "invite"
              ? topNav.inviteReplaceDraftProceed
              : topNav.editReplaceDraftProceed,
          cancelText: topNav.editReplaceDraftCancel,
        });
        if (!agreed) return false;
      }
      replaceState(createFlowStateForEditingPublishedRule(last));
      return true;
    },
    [replaceState, requestConfirm, state, topNav],
  );
}
