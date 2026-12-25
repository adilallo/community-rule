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
  const { draftQuestion } = useMessages();

  return useCallback(
    async (purpose: "edit" | "invite" = "edit"): Promise<boolean> => {
      const last = readLastPublishedRule();
      if (!last) return false;
      if (publishedRuleEditWouldReplaceDraft(state, last)) {
        const agreed = await requestConfirm({
          title: draftQuestion[purpose].title,
          description: draftQuestion[purpose].description,
          proceedText: draftQuestion[purpose].proceed,
          cancelText: draftQuestion.keep,
          keepFirst: true,
        });
        if (!agreed) return false;
      }
      replaceState(createFlowStateForEditingPublishedRule(last));
      return true;
    },
    [replaceState, requestConfirm, state, draftQuestion],
  );
}
