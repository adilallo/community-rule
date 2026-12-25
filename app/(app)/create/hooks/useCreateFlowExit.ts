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
import { writeLastPublishedRule } from "../../../../lib/create/lastPublishedRule";
import { isBackendSyncEnabled } from "../../../../lib/create/backendSyncEnabled";
import { createFlowStateHasProgress } from "../../../../lib/create/draftHydrationUtils";
import { mergeIntoAccountDraft } from "../../../../lib/create/mergeIntoAccountDraft";
import messages from "../../../../messages/en/index";
import { forgetCommunityCardVisit } from "../utils/communityCardVisit";
import { isAccountDraftUnread } from "../utils/unreadAccountDraft";
import { dialogHistoryDropped } from "./useCreateFlowDialogHistory";

export type CreateFlowExitClearState = CreateFlowContextValue["clearState"];

type AppRouterLike = { push: (_href: string) => void };

/**
 * Leave the create flow for a **signed-in** user. Caller must not invoke for anonymous users.
 */
export function useCreateFlowExit({
  state,
  currentStep,
  clearState,
  router,
  user,
  setDraftSaveBannerMessage,
  confirmLeave,
}: {
  state: CreateFlowState;
  currentStep: CreateFlowStep | null;
  clearState: CreateFlowExitClearState;
  router: AppRouterLike;
  user: { id: string; email: string } | null;
  /** Shown when a save fails. The person stays on the step and the browser copy is kept. */
  setDraftSaveBannerMessage?: (_message: string | null) => void;
  /** When exit would discard unsaved work, return true to proceed. Defaults to denying leave. */
  confirmLeave?: () => Promise<boolean>;
}): (_options?: { saveDraft?: boolean; skipConfirm?: boolean }) => Promise<void> {
  const latestRef = useRef({ state, currentStep });
  useLayoutEffect(() => {
    latestRef.current = { state, currentStep };
  });

  return useCallback(
    async (options?: { saveDraft?: boolean; skipConfirm?: boolean }) => {
      if (!user) return;

      const saveDraft = options?.saveDraft ?? false;

      if (!saveDraft && !options?.skipConfirm) {
        const confirmFn = confirmLeave ?? (async () => false);
        const confirmed = await confirmFn();
        if (!confirmed) return;
      }

      // The account's draft can arrive while a question is open, after this
      // function was made. Answers from before it and a flag from after it
      // would save the page's answers over the account's.
      const { state, currentStep } = latestRef.current;
      const accountDraftUnread = isAccountDraftUnread(user.id);

      const editingId = state.editingPublishedRuleId?.trim() ?? "";

      // The Leave dialog says the answers stay in this browser. Changes to a
      // finished Rule are the exception: the next Create rule would open them
      // as if they were a new draft.
      if (!saveDraft || (editingId === "" && !isBackendSyncEnabled())) {
        await dialogHistoryDropped();
        if (editingId !== "") clearState();
        router.push("/");
        return;
      }

      const prepared = await stateWithPendingCommunityAvatar(state);
      if (prepared.ok === false) {
        setDraftSaveBannerMessage?.(messages.create.upload.errors.generic);
        return;
      }
      const draftState = prepared.state;
      const saveFailed = messages.create.topNav.draftSaveBannerDescription;

      if (editingId !== "") {
        const payloadResult = buildPublishPayload(draftState);
        if (payloadResult.ok === false) {
          setDraftSaveBannerMessage?.(
            payloadResult.error === "missingCommunityName"
              ? messages.create.reviewAndComplete.publish.missingCommunityName
              : saveFailed,
          );
          return;
        }
        const { title, summary, document } = payloadResult;
        const updateResult = await updatePublishedRule(editingId, {
          title,
          summary: summary ?? null,
          document,
        });
        if (updateResult.ok === false) {
          setDraftSaveBannerMessage?.(saveFailed);
          return;
        }
        writeLastPublishedRule({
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
            return;
          }
          answers = mergeIntoAccountDraft(
            account.draft ?? {},
            draftState,
            user.email,
          );
        }
        const result = await saveDraftToServer({
          ...answers,
          ...(currentStep ? { currentStep } : {}),
        });
        if (result.ok === false) {
          setDraftSaveBannerMessage?.(saveFailed);
          return;
        }
      }

      setDraftSaveBannerMessage?.(null);
      await dialogHistoryDropped();
      clearState({ preserveCardWords: editingId === "" });
      // The new answers are saved, so Back must not bring the earlier ones.
      forgetCommunityCardVisit();
      router.push("/");
    },
    [
      clearState,
      router,
      user,
      setDraftSaveBannerMessage,
      confirmLeave,
    ],
  );
}
