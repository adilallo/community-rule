"use client";

import { useCallback, useLayoutEffect, useRef } from "react";
import type { AsyncConfirmOptions } from "../../../hooks/useAsyncConfirm";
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
import { publishedRuleVersion } from "../../../../lib/create/publishedRuleVersion";
import { isBackendSyncEnabled } from "../../../../lib/create/backendSyncEnabled";
import {
  createFlowStateHasProgress,
  sameCreateFlowDraftSnapshot,
} from "../../../../lib/create/draftHydrationUtils";
import { draftSavedMessage } from "../../../../lib/create/exitMessages";
import { takenOffInviteList } from "../../../../lib/create/inviteList";
import { syncRuleInvites } from "../../../../lib/create/inviteSync";
import { mergeIntoAccountDraft } from "../../../../lib/create/mergeIntoAccountDraft";
import { missingFilesMessage } from "../../../../lib/create/missingFilesMessage";
import {
  isEarlierEditDraft,
  readStoredWords,
} from "../../../../lib/create/readStoredWords";
import messages from "../../../../messages/en/createFlow";
import { useCommunityLogoUpload } from "../context/CommunityLogoUploadContext";
import { isAnotherDraftStored } from "../utils/anonymousDraftStorage";
import { forgetCommunityCardVisit } from "../utils/communityCardVisit";
import { CREATE_ROUTES } from "../utils/createFlowPaths";
import { deleteSavedDraft } from "../utils/deleteSavedDraft";
import { isCreateDialogOpen } from "../utils/isCreateDialogOpen";
import {
  clearCardWordsOf,
  clearCardWordsSavedFor,
  hasCardWordsOf,
  hasCardWordsSavedFor,
  saveCardWordsFor,
} from "../utils/openCardStorage";
import { isLoggedInAs } from "../utils/savedDraftWords";
import { isAccountDraftUnread } from "../utils/unreadAccountDraft";
import type { CheckRuleBeforeSave } from "./useReopenedRuleEdit";

export type CreateFlowExitClearState = CreateFlowContextValue["clearState"];

type AppRouterLike = { push: (_href: string) => void };

/** The statuses that say this browser may not change the Rule. */
const NOT_THEIR_RULE = new Set([401, 403, 404]);

/**
 * `failed` stays on the step with a message. `kept` stays because the person
 * chose the other draft on their account. `refused` is a guest whose answers
 * have no account to go to, or a Rule this browser may no longer change.
 * `unchecked` sent nothing to a finished Rule, and the page already says why.
 * `loggedOut` stays because the login ended while the page was open.
 * `uploading`, `uploadFailed` and `writing` are saved but stay, for a picture on
 * its way up, for one that got lost and for a dialog whose words are only on the
 * screen.
 */
export type CreateFlowExitOutcome =
  | "left"
  | "failed"
  | "kept"
  | "refused"
  | "unchecked"
  | "loggedOut"
  | "uploading"
  | "uploadFailed"
  | "writing";

/**
 * Save and exit, for someone logged in and for a guest's changes to a finished
 * Rule. A saved draft opens Profile, a saved Rule opens Home.
 *
 * Fields stay open while a save runs, and leaving empties the browser's copy.
 * So it saves again until what is stored is what is on the page.
 *
 * The server refuses a save that would replace another draft. Only then does
 * this ask, and the answer covers the one draft it was asked about.
 */
export function useCreateFlowExit({
  state,
  currentStep,
  clearState,
  updateState,
  router,
  user,
  isUploading = false,
  isDraftRefused = false,
  hasUploadFailed,
  requestConfirm,
  checkBeforeSave,
  setDraftSaveBannerMessage,
}: {
  state: CreateFlowState;
  currentStep: CreateFlowStep | null;
  clearState: CreateFlowExitClearState;
  updateState: CreateFlowContextValue["updateState"];
  router: AppRouterLike;
  user: { id: string; email: string } | null;
  isUploading?: boolean;
  /** The browser holds no copy of the page's answers. */
  isDraftRefused?: boolean;
  /** Whether a picture failed since the press. Asked after the save. */
  hasUploadFailed?: () => boolean;
  requestConfirm: (_opts: AsyncConfirmOptions) => Promise<boolean>;
  /** Has to allow every update of a finished Rule. */
  checkBeforeSave: CheckRuleBeforeSave;
  /** Shown when a save fails. The person stays on the step and the browser copy is kept. */
  setDraftSaveBannerMessage?: (_message: string | null) => void;
}): () => Promise<CreateFlowExitOutcome> {
  const latestRef = useRef({ state, currentStep, isUploading });
  useLayoutEffect(() => {
    latestRef.current = { state, currentStep, isUploading };
  });
  /**
   * A save that ended an earlier draft while nobody could say for which
   * account, so the words waiting for that draft are still there.
   */
  const uncheckedSaveRef = useRef<string | undefined>(undefined);
  const { showNoRoom } = useCommunityLogoUpload();
  /** Said once, or a full account could never leave this way. */
  const isNoRoomSaidRef = useRef(false);

  return useCallback(async () => {
    const saveFailed = isDraftRefused
      ? messages.create.topNav.draftSaveNoRoomDescription
      : messages.create.topNav.draftSaveBannerDescription;
    let savedDraft = false;
    /** The account's draft from before this press, once it had to be fetched. */
    let accountDraft: CreateFlowState | null = null;
    let revision: string | undefined;
    /** What the finished Rule says since this press saved it. */
    let ruleVersion: string | undefined;
    /** The save this one may replace, once that is not the page's own. */
    let replaces: string | undefined;
    /** The account held no draft, or one that this press replaces. */
    let isOtherDraftGone = false;
    /** The session said so after the last save. Only asked when words depend on it. */
    let isAccountConfirmed = false;
    /** Known here before the page has drawn it, which can be after the save. */
    let isNoRoomNew = false;

    const stay = (outcome: CreateFlowExitOutcome, message: string | null) => {
      // Without it the next login would take this browser's copy for an older one.
      if (revision) updateState({ serverDraftRevision: revision });
      // Not before the last save: a new value on the page asks for another one.
      if (ruleVersion) updateState({ editingRuleVersion: ruleVersion });
      setDraftSaveBannerMessage?.(message);
      return outcome;
    };

    for (;;) {
      // The account's draft can arrive while a press waits for the session,
      // after this function was made. Answers from before it and a flag from
      // after it would save the page's answers over the account's.
      let { state, currentStep } = latestRef.current;
      let storedWords: Partial<CreateFlowState> = {};
      if (isEarlierEditDraft(state)) {
        const read = await readStoredWords(() => latestRef.current.state);
        if (read.ok === false) {
          const check = read.isNotTheirs
            ? // Nothing is saved without the Rule's own words. This says why.
              await checkBeforeSave({
                ruleId: state.editingPublishedRuleId?.trim() ?? "",
                startedFrom: state.editingRuleVersion,
                sending: "",
              })
            : null;
          if (check?.outcome === "loggedOut") {
            return user ? stay("loggedOut", null) : "refused";
          }
          if (check?.outcome === "stopped") return stay("unchecked", null);
          return stay("failed", saveFailed);
        }
        ({ draft: state, words: storedWords } = read);
        currentStep = latestRef.current.currentStep;
      }
      const editingId = state.editingPublishedRuleId?.trim() ?? "";
      if (!user && editingId === "") return "refused";
      const accountDraftUnread = user !== null && isAccountDraftUnread(user.id);

      // Nowhere to save it, so the browser copy stays.
      if (editingId === "" && !isBackendSyncEnabled()) {
        if (isDraftRefused) return stay("failed", saveFailed);
        router.push(CREATE_ROUTES.root);
        return "left";
      }

      const toSave = { ...state, ...storedWords };
      // The logo kept in the browser is the other tab's draft's then.
      const prepared = isAnotherDraftStored(state)
        ? ({ ok: true, state: toSave } as const)
        : await stateWithPendingCommunityAvatar(toSave, user?.id);
      if (prepared.ok === false) {
        if (prepared.reason === "logged_out") return stay("loggedOut", null);
        return stay("failed", messages.create.upload.errors.generic);
      }
      if ("hasNoRoom" in prepared && !isNoRoomSaidRef.current) {
        isNoRoomSaidRef.current = true;
        isNoRoomNew = showNoRoom();
      }
      const draftState = prepared.state;
      let stored = draftState;

      if (editingId !== "") {
        const payloadResult = buildPublishPayload(draftState);
        if (payloadResult.ok === false) {
          return stay(
            "failed",
            payloadResult.error === "missingCommunityName"
              ? messages.create.reviewAndComplete.publish.missingCommunityName
              : saveFailed,
          );
        }
        const { title, summary, document, communityPlace } = payloadResult;
        const sending = publishedRuleVersion({ title, summary, document });
        const check = await checkBeforeSave({
          ruleId: editingId,
          startedFrom: ruleVersion ?? draftState.editingRuleVersion,
          sending,
        });
        if (check.outcome === "loggedOut") {
          return user ? stay("loggedOut", null) : "refused";
        }
        if (check.outcome === "stopped") return stay("unchecked", null);
        // The page changed while this waited for the answer.
        if (!sameCreateFlowDraftSnapshot(latestRef.current.state, state)) {
          continue;
        }
        const updateResult = await updatePublishedRule(editingId, {
          title,
          summary: summary ?? null,
          document,
          ...(communityPlace ? { communityPlace } : {}),
        });
        if (updateResult.ok === false) {
          if (
            !user &&
            updateResult.status !== undefined &&
            NOT_THEIR_RULE.has(updateResult.status)
          ) {
            return "refused";
          }
          if (updateResult.status === 401) return stay("loggedOut", null);
          const { missingFiles } = updateResult;
          return stay(
            "failed",
            missingFiles
              ? missingFilesMessage(document, missingFiles)
              : saveFailed,
          );
        }
        const last = readLastPublishedRule();
        const kept = last?.id === editingId ? last : null;
        writeLastPublishedRule({
          ...(kept?.finishedAt ? { finishedAt: kept.finishedAt } : {}),
          ...(kept?.agreement
            ? {
                agreement: {
                  ...kept.agreement,
                  changed: updateResult.agreementChanged === true,
                },
              }
            : {}),
          ...(kept?.ownerEmail ? { ownerEmail: kept.ownerEmail } : {}),
          ...(kept?.guestBanner ? { guestBanner: kept.guestBanner } : {}),
          id: editingId,
          title,
          summary: summary ?? null,
          document,
        });
        ruleVersion = sending;
        // Leaving empties the only note of who was taken off the list.
        const removal = await syncRuleInvites({
          ruleId: editingId,
          removed: takenOffInviteList(latestRef.current.state),
          listed: [],
        });
        if (removal.ok === false) {
          return removal.reason === "loggedOut"
            ? stay("loggedOut", null)
            : stay("failed", saveFailed);
        }
        const { serverDraftRevision } = draftState;
        if (user && !accountDraftUnread && serverDraftRevision) {
          await deleteSavedDraft(serverDraftRevision, user.id);
        }
      } else if (createFlowStateHasProgress(draftState)) {
        if (accountDraftUnread) {
          if (!accountDraft) {
            const account = await loadServerDraft(user.id);
            if (account.ok === false) {
              return account.loggedOut
                ? stay("loggedOut", null)
                : stay("failed", saveFailed);
            }
            accountDraft = account.draft ?? {};
            isOtherDraftGone = account.draft === null;
          }
          // Onto the draft from before the press each time: an answer taken
          // away since the first save would come back from that save.
          stored = mergeIntoAccountDraft(accountDraft, draftState, user?.email);
        }
        const result = await saveDraftToServer(
          {
            ...stored,
            ...(currentStep ? { currentStep } : {}),
            ...(replaces ? { serverDraftRevision: replaces } : {}),
          },
          user?.id,
        );
        if (result.ok === false) {
          if (result.status === 401 || result.isOtherAccount) {
            return stay("loggedOut", null);
          }
          if (!result.anotherDraft) return stay("failed", saveFailed);
          if (accountDraftUnread) {
            // Saved since it was read above. Both go together again.
            accountDraft = null;
            replaces = undefined;
            continue;
          }
          const { saveAndExit } = messages.draftQuestion;
          const isReplacing = await requestConfirm({
            title: saveAndExit.title,
            description: saveAndExit.description,
            proceedText: saveAndExit.proceed,
            cancelText: saveAndExit.keep,
            keepFirst: true,
          });
          if (!isReplacing) return stay("kept", null);
          replaces = result.anotherDraft;
          isOtherDraftGone = true;
          continue;
        }
        savedDraft = true;
        const replaced = replaces ?? stored.serverDraftRevision;
        if (
          (!accountDraftUnread && !draftState.serverDraftRevision) ||
          (replaced && replaced === uncheckedSaveRef.current)
        ) {
          isOtherDraftGone = true;
        }
        if (user) {
          const mustClear = isOtherDraftGone && hasCardWordsSavedFor(user.id);
          // In another tab someone else can have logged in since this page opened.
          isAccountConfirmed =
            (mustClear || hasCardWordsOf(undefined)) &&
            (await isLoggedInAs(user.id));
          if (mustClear && isAccountConfirmed) clearCardWordsSavedFor(user.id);
          uncheckedSaveRef.current =
            mustClear && !isAccountConfirmed ? result.revision : undefined;
        }
        replaces = result.revision ?? replaces;
        // The page does not hold all of a merged save, so it may not claim it.
        revision = accountDraftUnread ? undefined : result.revision;
      }

      const latest = latestRef.current;
      const isStored =
        latest.currentStep === currentStep &&
        (sameCreateFlowDraftSnapshot(latest.state, state) ||
          sameCreateFlowDraftSnapshot(latest.state, stored));
      if (!isStored) continue;
      if (latest.isUploading) return stay("uploading", null);
      if (isNoRoomNew || hasUploadFailed?.()) return stay("uploadFailed", null);
      if (isCreateDialogOpen()) return stay("writing", null);

      if (
        editingId === "" &&
        savedDraft &&
        !isAccountConfirmed &&
        hasCardWordsOf(undefined)
      ) {
        // Left behind, these words would turn up in the next draft made here.
        return stay("failed", saveFailed);
      }

      setDraftSaveBannerMessage?.(null);
      if (editingId !== "") clearCardWordsOf(editingId);
      else if (savedDraft && user) saveCardWordsFor(user.id);
      clearState();
      // The new answers are saved, so Back must not bring the earlier ones.
      forgetCommunityCardVisit();
      if (savedDraft) draftSavedMessage.leave();
      router.push(savedDraft ? "/profile" : CREATE_ROUTES.root);
      return "left";
    }
  }, [
    clearState,
    updateState,
    router,
    user,
    isDraftRefused,
    hasUploadFailed,
    requestConfirm,
    checkBeforeSave,
    setDraftSaveBannerMessage,
    showNoRoom,
  ]);
}
