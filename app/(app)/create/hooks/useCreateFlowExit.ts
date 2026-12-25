"use client";

import { useCallback, useLayoutEffect, useRef } from "react";
import type {
  CreateFlowContextValue,
  CreateFlowState,
  CreateFlowStep,
} from "../types";
import { buildPublishPayload } from "../../../../lib/create/buildPublishPayload";
import { stateWithPendingCommunityAvatar } from "../../../../lib/create/flushPendingCommunityAvatar";
import {
  loadServerDraft,
  saveDraftToServer,
  updatePublishedRule,
} from "../../../../lib/create/api";
import {
  readLastPublishedRule,
  writeLastPublishedRule,
} from "../../../../lib/create/lastPublishedRule";
import { isBackendSyncEnabled } from "../../../../lib/create/backendSyncEnabled";
import { createFlowStateHasProgress } from "../../../../lib/create/draftHydrationUtils";
import { draftSavedMessage } from "../../../../lib/create/exitMessages";
import { mergeIntoAccountDraft } from "../../../../lib/create/mergeIntoAccountDraft";
import messages from "../../../../messages/en/index";
import { forgetCommunityCardVisit } from "../utils/communityCardVisit";
import { CREATE_ROUTES } from "../utils/createFlowPaths";
import { isAccountDraftUnread } from "../utils/unreadAccountDraft";

export type CreateFlowExitClearState = CreateFlowContextValue["clearState"];

type AppRouterLike = { push: (_href: string) => void };

/** The statuses that say this browser may not change the Rule. */
const NOT_THEIR_RULE = new Set([401, 403, 404]);

/**
 * `failed` stays on the step with a message. `refused` is a guest whose answers
 * have no account to go to, or a Rule this browser may no longer change.
 */
export type CreateFlowExitOutcome = "left" | "failed" | "refused";

/**
 * Save and exit, for someone logged in and for a guest's changes to a finished
 * Rule. A saved draft opens Profile, a saved Rule opens Home.
 */
export function useCreateFlowExit({
  state,
  currentStep,
  clearState,
  router,
  user,
  setDraftSaveBannerMessage,
}: {
  state: CreateFlowState;
  currentStep: CreateFlowStep | null;
  clearState: CreateFlowExitClearState;
  router: AppRouterLike;
  user: { id: string; email: string } | null;
  /** Shown when a save fails. The person stays on the step and the browser copy is kept. */
  setDraftSaveBannerMessage?: (_message: string | null) => void;
}): () => Promise<CreateFlowExitOutcome> {
  const latestRef = useRef({ state, currentStep });
  useLayoutEffect(() => {
    latestRef.current = { state, currentStep };
  });

  return useCallback(async () => {
    // The account's draft can arrive while a press waits for the session,
    // after this function was made. Answers from before it and a flag from
    // after it would save the page's answers over the account's.
    const { state, currentStep } = latestRef.current;
    const editingId = state.editingPublishedRuleId?.trim() ?? "";
    if (!user && editingId === "") return "refused";
    const accountDraftUnread = user !== null && isAccountDraftUnread(user.id);

    // Nowhere to save it, so the browser copy stays.
    if (editingId === "" && !isBackendSyncEnabled()) {
      router.push(CREATE_ROUTES.root);
      return "left";
    }

    const prepared = await stateWithPendingCommunityAvatar(state);
    if (prepared.ok === false) {
      setDraftSaveBannerMessage?.(messages.create.upload.errors.generic);
      return "failed";
    }
    const draftState = prepared.state;
    const saveFailed = messages.create.topNav.draftSaveBannerDescription;
    let savedDraft = false;

    if (editingId !== "") {
      const payloadResult = buildPublishPayload(draftState);
      if (payloadResult.ok === false) {
        setDraftSaveBannerMessage?.(
          payloadResult.error === "missingCommunityName"
            ? messages.create.reviewAndComplete.publish.missingCommunityName
            : saveFailed,
        );
        return "failed";
      }
      const { title, summary, document } = payloadResult;
      const updateResult = await updatePublishedRule(editingId, {
        title,
        summary: summary ?? null,
        document,
      });
      if (updateResult.ok === false) {
        if (
          !user &&
          updateResult.status !== undefined &&
          NOT_THEIR_RULE.has(updateResult.status)
        ) {
          return "refused";
        }
        setDraftSaveBannerMessage?.(saveFailed);
        return "failed";
      }
      const stored = readLastPublishedRule();
      const kept = stored?.id === editingId ? stored : null;
      writeLastPublishedRule({
        ...(kept?.finishedAt ? { finishedAt: kept.finishedAt } : {}),
        ...(kept?.agreement ? { agreement: kept.agreement } : {}),
        ...(kept?.ownerEmail ? { ownerEmail: kept.ownerEmail } : {}),
        ...(kept?.guestBanner ? { guestBanner: kept.guestBanner } : {}),
        id: editingId,
        title,
        summary: summary ?? null,
        document,
      });
    } else if (createFlowStateHasProgress(draftState)) {
      let answers = draftState;
      if (accountDraftUnread) {
        const account = await loadServerDraft();
        if (account.ok === false) {
          setDraftSaveBannerMessage?.(saveFailed);
          return "failed";
        }
        answers = mergeIntoAccountDraft(
          account.draft ?? {},
          draftState,
          user?.email,
        );
      }
      const result = await saveDraftToServer({
        ...answers,
        ...(currentStep ? { currentStep } : {}),
      });
      if (result.ok === false) {
        setDraftSaveBannerMessage?.(saveFailed);
        return "failed";
      }
      savedDraft = true;
    }

    setDraftSaveBannerMessage?.(null);
    clearState({ preserveCardWords: savedDraft });
    // The new answers are saved, so Back must not bring the earlier ones.
    forgetCommunityCardVisit();
    if (savedDraft) draftSavedMessage.leave();
    router.push(savedDraft ? "/profile" : CREATE_ROUTES.root);
    return "left";
  }, [clearState, router, user, setDraftSaveBannerMessage]);
}
