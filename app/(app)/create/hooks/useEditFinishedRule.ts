"use client";

import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import type { AsyncConfirmOptions } from "../../../hooks/useAsyncConfirm";
import { useAuthModal } from "../../../contexts/AuthModalContext";
import { useMessages } from "../../../contexts/MessagesContext";
import { fetchAuthSession } from "../../../../lib/create/api";
import { createFlowStateForEditingPublishedRule } from "../../../../lib/create/beginEditingPublishedRule";
import { readLastPublishedRule } from "../../../../lib/create/lastPublishedRule";
import { useCreateFlow } from "../context/CreateFlowContext";
import { useShownAccountId } from "../context/ShownAccountContext";
import {
  accountHoldsThisVersion,
  finishedRuleWouldReplaceDraft,
  replaceBrowserDraft,
} from "../utils/continueSavedDraft";
import { createCompletedPath } from "../utils/createFlowPaths";
import { seedContinuedDraftLocalStorage } from "../utils/seedContinuedDraftLocalStorage";

/** The press being answered. The header and the page each have a button. */
let currentPress: object | null = null;

/**
 * Loads the finished Rule into the wizard, asking first when that would
 * replace another draft. `"invite"` asks in the words of Invite your members.
 * A copy belongs to an account, so without a login it opens the login instead.
 *
 * @returns a function that resolves false when nothing was loaded, so the
 * caller must stay on the page.
 */
export function useEditFinishedRule(
  requestConfirm: (_options: AsyncConfirmOptions) => Promise<boolean>,
) {
  const { state, replaceState } = useCreateFlow();
  const userId = useShownAccountId();
  const { draftQuestion } = useMessages();
  const { openLogin } = useAuthModal();
  // The question can stay open for hours while another tab changes the draft.
  const stateRef = useRef(state);
  useLayoutEffect(() => {
    stateRef.current = state;
  });

  const ownPressRef = useRef<object | null>(null);
  useEffect(
    () => () => {
      // Its question is gone with the page and never gets an answer.
      if (currentPress === ownPressRef.current) currentPress = null;
    },
    [],
  );

  return useCallback(
    async (purpose: "edit" | "invite" = "edit"): Promise<boolean> => {
      const asked = readLastPublishedRule();
      if (!asked || currentPress) return false;
      const press = {};
      currentPress = press;
      ownPressRef.current = press;
      try {
        if (asked.copiedFromTitle) {
          const session = await fetchAuthSession();
          if (currentPress !== press) return false;
          if (!session.user && !session.failed) {
            openLogin({
              nextPath: createCompletedPath({ ruleId: asked.id }),
              email: session.invitedEmail,
            });
            return false;
          }
        }
        return await replaceBrowserDraft({
          onScreen: () => stateRef.current,
          losesDraft: async (found) =>
            finishedRuleWouldReplaceDraft(asked, found) &&
            !(await accountHoldsThisVersion(found, userId)),
          ask: () =>
            requestConfirm({
              title: draftQuestion[purpose].title,
              description: draftQuestion[purpose].description,
              proceedText: draftQuestion[purpose].proceed,
              cancelText: draftQuestion.keep,
              keepFirst: true,
            }),
          write: () => {
            const rule = readLastPublishedRule();
            if (currentPress !== press || rule?.id !== asked.id) return false;
            const edit = createFlowStateForEditingPublishedRule(rule);
            seedContinuedDraftLocalStorage(edit);
            // Storage does not reach the page until the session is known.
            replaceState(edit);
            return true;
          },
        });
      } finally {
        if (currentPress === press) currentPress = null;
      }
    },
    [replaceState, requestConfirm, draftQuestion, openLogin, userId],
  );
}
