"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { buildPublishPayload } from "../../../../lib/create/buildPublishPayload";
import { canonicalJson } from "../../../../lib/create/canonicalJson";
import { createFlowStateHasProgress } from "../../../../lib/create/draftHydrationUtils";
import { answersVersion } from "../../../../lib/create/finishedAnswers";
import { stateWithPendingCommunityAvatar } from "../../../../lib/create/flushPendingCommunityAvatar";
import {
  publishRule,
  updatePublishedRule,
} from "../../../../lib/create/api";
import {
  syncRuleInvites,
  uniqueInviteEmails,
} from "../../../../lib/create/inviteSync";
import { withoutHowToSuggestChanges } from "../../../../lib/create/howToSuggestChanges";
import { tidyInviteMessage } from "../../../../lib/create/inviteMessage";
import { formatInviteSendFailedCopy } from "../../../../lib/create/inviteSendFailedCopy";
import {
  GUEST_COMPLETED_BANNER,
  readLastPublishedRule,
  writeLastPublishedRule,
  type GuestCompletedBanner,
} from "../../../../lib/create/lastPublishedRule";
import { missingFilesMessage } from "../../../../lib/create/missingFilesMessage";
import { publishedRuleVersion } from "../../../../lib/create/publishedRuleVersion";
import {
  isEarlierEditDraft,
  readStoredWords,
} from "../../../../lib/create/readStoredWords";
import { emptyRuleAgreement } from "../../../../lib/ruleAgreement";
import messages from "../../../../messages/en/createFlow";
import {
  useCommunityLogoUpload,
  type SettledCommunityLogo,
} from "../context/CommunityLogoUploadContext";
import type { CreateFlowState } from "../types";
import {
  CREATE_FLOW_COMPLETED_CELEBRATE_QUERY,
  CREATE_FLOW_COMPLETED_CELEBRATE_VALUE,
  CREATE_FLOW_COMPLETED_SAVED_QUERY,
  CREATE_FLOW_COMPLETED_SAVED_VALUE,
} from "../utils/flowSteps";
import { createFlowStepPath } from "../utils/createFlowPaths";
import {
  clearAnonymousCreateFlowStorage,
  isAnotherDraftStored,
  readAnonymousCreateFlowStateUntracked,
} from "../utils/anonymousDraftStorage";
import { clearCoreValueDetailsLocalStorage } from "../utils/coreValueDetailsLocalStorage";
import { deleteSavedDraft } from "../utils/deleteSavedDraft";
import { pressGuestFinish } from "../utils/guestFinishId";
import { clearCardWordsOf } from "../utils/openCardStorage";
import { isAccountDraftUnread } from "../utils/unreadAccountDraft";
import type { CheckRuleBeforeSave } from "./useReopenedRuleEdit";

/**
 * A draft started or changed since then may be here by now, and it stays.
 *
 * @returns whether the finished answers were still here.
 */
function clearFinishedAnswersFromBrowser(finished: string[]): boolean {
  const stored = answersVersion(readAnonymousCreateFlowStateUntracked());
  if (!finished.includes(stored)) return false;
  clearAnonymousCreateFlowStorage();
  clearCoreValueDetailsLocalStorage();
  return true;
}

type SaveRefusal = {
  error: string;
  status?: number;
  retryAfterMs?: number;
  missingFiles?: string[];
};

/** No answer, or a gateway's: the save may still have gone through. */
function saveOutcomeUnknown({ status }: SaveRefusal): boolean {
  return !status || status === 502 || status === 504;
}

function saveRefusalCopy(
  refusal: SaveRefusal,
  ruleDocument: Record<string, unknown>,
): {
  title: string;
  message: string;
} {
  const copy = messages.create.reviewAndComplete.publish;
  const { status, retryAfterMs, error, missingFiles } = refusal;
  if (missingFiles) {
    return {
      title: copy.publishBannerTitle,
      message: missingFilesMessage(ruleDocument, missingFiles),
    };
  }
  if (status === 429) {
    return {
      title: copy.notSavedTitle,
      message: retryAfterMs === undefined ? error : copy.rateLimited,
    };
  }
  if (status === 409) {
    return { title: copy.savedOnAccountTitle, message: copy.savedOnAccount };
  }
  const title = copy.publishBannerTitle;
  if (saveOutcomeUnknown(refusal)) {
    return { title, message: copy.saveUnanswered };
  }
  if (status !== undefined && status >= 500) {
    return { title, message: copy.changesNotSaved };
  }
  return { title, message: copy.genericPublishFailed };
}

type AppRouterLike = { push: (_href: string) => void };

/** A finished page that is not open by then may never be. */
const OPENING_MS = 15_000;

type OpenLogin = (args: {
  variant: "default" | "saveProgress" | "keepRule" | "invite";
  nextPath: string;
}) => void;

type SessionUser = { id: string; email: string };

export type FinalizeOptions = {
  /** When true, finish without sending the current email list. */
  skipInvites?: boolean;
  /** Invites to a Rule whose answers are not open for changes here. */
  invitesOnly?: boolean;
};

export type UseCreateFlowFinalizeResult = {
  publishBannerTitle: string | null;
  publishBannerMessage: string | null;
  setPublishBannerMessage: (_message: string | null) => void;
  isPublishing: boolean;
  finalize: (_opts?: FinalizeOptions) => Promise<void>;
};

/** Invite / Finish → publish: banner + `isPublishing`, consumed by `CreateFlowLayoutClient`. */
export function useCreateFlowFinalize({
  state: shownState,
  router,
  openLogin,
  updateState,
  loginReturnPath,
  sessionUser,
  settledLogo,
  checkBeforeSave,
  onGuestPublished,
  onPublished,
  onInvitesSent,
}: {
  state: CreateFlowState;
  router: AppRouterLike;
  openLogin: OpenLogin;
  updateState: (_patch: Partial<CreateFlowState>) => void;
  /** Session gate return path (`?syncDraft=1`) — differs for `/create/edit-rule` vs `/create/final-review`. */
  loginReturnPath: string;
  /**
   * `undefined` while `/api/auth/session` is in flight — publish is a no-op
   * until it resolves. `null` is a guest (anonymous publish).
   */
  sessionUser: SessionUser | null | undefined;
  /** Waits for a logo that is still being sent, and hands over its answers. */
  settledLogo?: () => Promise<SettledCommunityLogo>;
  /** Has to allow every update of a finished Rule. */
  checkBeforeSave: CheckRuleBeforeSave;
  /** Guest publish succeeded; `skippedInvites` when stakeholder emails were not sent. */
  onGuestPublished?: (_info: { skippedInvites: boolean }) => void;
  /**
   * First publish or a saved edit of a finished Rule. Clears the in-progress
   * wizard draft so the next Create rule starts empty instead of reopening
   * Invite your members.
   */
  onPublished?: () => void;
  /**
   * Every invitation of this send went out. Called instead of `onPublished`,
   * and the page stays where it is.
   */
  onInvitesSent?: (_sent: { ruleId: string; emails: string[] }) => void;
}): UseCreateFlowFinalizeResult {
  const [publishBannerTitle, setPublishBannerTitle] = useState<string | null>(
    null,
  );
  const [publishBannerMessage, setPublishBannerMessage] = useState<
    string | null
  >(null);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isOpening, startOpening] = useTransition();
  const [isOpeningLate, setIsOpeningLate] = useState(false);
  /** The Rule is saved and its answers are gone. Only its page is missing. */
  const finishedPathRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isOpening || isOpeningLate) return;
    const timer = setTimeout(() => setIsOpeningLate(true), OPENING_MS);
    return () => clearTimeout(timer);
  }, [isOpening, isOpeningLate]);
  const openFinished = useCallback(
    (path: string) => {
      finishedPathRef.current = path;
      setIsOpeningLate(false);
      startOpening(() => router.push(path));
    },
    [router],
  );
  const { showNoRoom } = useCommunityLogoUpload();
  // An answer can take minutes. By then the person may be on another step with
  // changed answers, or no longer in the create flow at all.
  const latestStateRef = useRef(shownState);
  const mountedRef = useRef(false);
  useEffect(() => {
    latestStateRef.current = shownState;
  }, [shownState]);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const showBanner = useCallback((title: string, message: string) => {
    setPublishBannerTitle(title);
    setPublishBannerMessage(message);
  }, []);

  const showInvitesNotSentBanner = useCallback(
    (emails: string[], limitMessage?: string) => {
      const formatted = formatInviteSendFailedCopy(
        emails,
        messages.create.reviewAndComplete.confirmStakeholders,
      );
      showBanner(formatted.title, limitMessage ?? formatted.description);
    },
    [showBanner],
  );

  const finalize = useCallback(
    async (opts?: FinalizeOptions) => {
      if (sessionUser === undefined) return;
      const publishCopy = messages.create.reviewAndComplete.publish;
      const isGuest = sessionUser === null;
      const ownerEmail = sessionUser?.email.trim().toLowerCase();
      const skipInvites = opts?.skipInvites === true;
      const invitesOnly = opts?.invitesOnly === true;
      // Going on would make a new Rule out of this copy.
      if (invitesOnly && !shownState.editingPublishedRuleId?.trim()) return;
      if (finishedPathRef.current && !createFlowStateHasProgress(shownState)) {
        openFinished(finishedPathRef.current);
        return;
      }
      finishedPathRef.current = null;

      setPublishBannerTitle(null);
      setPublishBannerMessage(null);
      setIsPublishing(true);
      // Timed with the answers: after a wait the time could be later than that
      // of a press with newer ones, and these would replace them.
      const guestPress = isGuest && !invitesOnly ? pressGuestFinish() : undefined;
      // An account draft that never reached this page is not what the Rule is
      // made from. Read with the answers: it can arrive during any wait below.
      const draftUnread = !isGuest && isAccountDraftUnread(sessionUser.id);
      // Invites alone need no words, logo or document. A problem with one of
      // them would stop the emails.
      let state = shownState;
      let onPage = shownState;
      let isNotTheirRule = false;
      if (!invitesOnly && isEarlierEditDraft(state)) {
        const read = await readStoredWords(() => latestStateRef.current);
        if (read.ok === true) {
          onPage = read.draft;
          state = { ...read.draft, ...read.words };
          updateState(read.words);
        } else if (read.isNotTheirs) {
          state = onPage = latestStateRef.current;
          isNotTheirRule = true;
        } else {
          setIsPublishing(false);
          showBanner(
            publishCopy.publishBannerTitle,
            publishCopy.changesNotSaved,
          );
          return;
        }
      }
      const showLogoFailure = () => {
        setIsPublishing(false);
        showBanner(
          publishCopy.publishBannerTitle,
          messages.create.upload.errors.generic,
        );
      };
      const logo = invitesOnly
        ? undefined
        : settledLogo && (await settledLogo());
      if (logo?.ok === false) {
        showLogoFailure();
        return;
      }
      onPage = { ...onPage, ...logo?.answers };
      state = { ...state, ...logo?.answers };
      // The logo kept in the browser is the other tab's draft's then.
      const prepared =
        invitesOnly || isAnotherDraftStored(state)
          ? ({ ok: true, state } as const)
          : await stateWithPendingCommunityAvatar(state, sessionUser?.id);
      if (prepared.ok === false) {
        if (prepared.reason === "logged_out") {
          setIsPublishing(false);
          if (!mountedRef.current) return;
          openLogin({ variant: "default", nextPath: loginReturnPath });
          return;
        }
        showLogoFailure();
        return;
      }
      const hasNoRoom = "hasNoRoom" in prepared;
      if (hasNoRoom) showNoRoom();
      if (prepared.state.communityAvatarUrl !== state.communityAvatarUrl) {
        updateState({ communityAvatarUrl: prepared.state.communityAvatarUrl });
      }
      const payloadResult = invitesOnly
        ? null
        : buildPublishPayload(prepared.state);
      if (payloadResult?.ok === false) {
        setIsPublishing(false);
        showBanner(
          publishCopy.publishBannerTitle,
          payloadResult.error === "missingCommunityName"
            ? publishCopy.missingCommunityName
            : payloadResult.error,
        );
        return;
      }
      const finished = answersVersion(prepared.state);
      const finishedVersions = [finished];
      // The page can show the answers as pressed until its next render.
      const savedVersions = [onPage, state, prepared.state].map(
        answersVersion,
      );
      // Sending invites alone saves no answers, so the draft has to stay.
      const sourceRevision =
        draftUnread || invitesOnly ? undefined : state.serverDraftRevision;
      const answersChangedSince = () =>
        !savedVersions.includes(answersVersion(latestStateRef.current));
      /** The Rule is saved, but it is not what is on the screen any more. */
      const keepChangedAnswers = (failedInvites: boolean) => {
        setIsPublishing(false);
        showBanner(
          publishCopy.savedWithoutChangesTitle,
          failedInvites
            ? publishCopy.savedWithoutChangesInvites
            : publishCopy.savedWithoutChanges,
        );
      };

      const editingId =
        typeof state.editingPublishedRuleId === "string"
          ? state.editingPublishedRuleId.trim()
          : "";
      /** The draft ends here, or goes on as this Rule: words kept on it go. */
      const dropCardWords = () => {
        // Sending invites alone takes nothing over from the draft.
        if (!invitesOnly) clearCardWordsOf(editingId || undefined);
      };
      /** Another logo can be picked while the answer is on its way. */
      const logoLeftOut = (logoRemoved?: true): Partial<CreateFlowState> =>
        logoRemoved &&
        latestStateRef.current.communityAvatarUrl ===
          prepared.state.communityAvatarUrl
          ? {
              communityAvatarUrl: undefined,
              communityAvatarFileName: undefined,
            }
          : {};
      let ruleVersion = state.editingRuleVersion;
      const listedEmails = uniqueInviteEmails(state.stakeholderEmails).filter(
        (email) => email !== ownerEmail,
      );
      const inviteMessage = tidyInviteMessage(state.inviteMessage);
      const failedBefore = uniqueInviteEmails(state.failedInviteEmails);
      // Drafts from before `inviteAttempt` can hold rows whose mail failed.
      // The server cannot tell those from sent ones, so they are made anew.
      const unmailedRows = state.inviteAttempt === undefined ? failedBefore : [];
      const attemptedBefore = uniqueInviteEmails([
        ...(state.inviteAttempt?.emails ?? []),
        ...failedBefore,
      ]);
      const sendUnfinished =
        state.inviteAttempt !== undefined || failedBefore.length > 0;

      const finish = async (landing: {
        newRule: boolean;
        ruleId: string;
        invited: string[];
        send?: boolean;
      }) => {
        // An edit has this only when it came from the account's draft. Another
        // draft there is left alone.
        if (!isGuest && sourceRevision) {
          await deleteSavedDraft(sourceRevision, sessionUser.id);
        }
        if (!mountedRef.current) {
          if (clearFinishedAnswersFromBrowser(finishedVersions)) {
            dropCardWords();
          }
          return;
        }
        if (answersChangedSince()) {
          keepChangedAnswers(false);
          return;
        }
        dropCardWords();
        setIsPublishing(false);
        if (onInvitesSent && landing.invited.length > 0) {
          onInvitesSent({ ruleId: landing.ruleId, emails: landing.invited });
          if (hasNoRoom) showNoRoom();
          return;
        }
        if (onPublished) {
          onPublished();
        } else {
          updateState({
            editingPublishedRuleId: undefined,
            editingRuleVersion: undefined,
            ...(sendUnfinished
              ? { failedInviteEmails: [], inviteAttempt: undefined }
              : {}),
          });
        }
        // The message about a logo goes with its draft, which ended just now.
        if (hasNoRoom) showNoRoom();
        openFinished(
          createFlowStepPath(
            "completed",
            landing.newRule
              ? {
                  [CREATE_FLOW_COMPLETED_CELEBRATE_QUERY]:
                    CREATE_FLOW_COMPLETED_CELEBRATE_VALUE,
                }
              : {
                  ruleId: landing.ruleId,
                  ...(landing.send
                    ? {}
                    : {
                        [CREATE_FLOW_COMPLETED_SAVED_QUERY]:
                          CREATE_FLOW_COMPLETED_SAVED_VALUE,
                      }),
                },
          ),
        );
      };

      /** The Rule is saved. Invite, take back, then leave the page if all went out. */
      const settleInvites = async (saved: {
        ruleId: string;
        newRule: boolean;
        send: boolean;
        logoRemoved?: true;
      }) => {
        const goOnAsRule = (
          emails: string[],
          sent: string[],
          failedInviteEmails?: string[],
        ) => {
          if (saved.ruleId !== editingId) dropCardWords();
          updateState({
            ...logoLeftOut(saved.logoRemoved),
            editingPublishedRuleId: saved.ruleId,
            editingRuleVersion: ruleVersion,
            inviteAttempt: { emails, newRule: saved.newRule, sent },
            ...(failedInviteEmails ? { failedInviteEmails } : {}),
          });
        };
        // Tied to the Rule, these answers would be replaced by what it holds.
        const mustStayApart = () =>
          !mountedRef.current || (!editingId && answersChangedSince());
        const attempted = uniqueInviteEmails([
          ...attemptedBefore,
          ...(saved.send ? listedEmails : []),
        ]);
        const result = await syncRuleInvites({
          ruleId: saved.ruleId,
          removed: attemptedBefore.filter(
            (email) =>
              !listedEmails.includes(email) ||
              (saved.send && unmailedRows.includes(email)),
          ),
          listed: saved.send ? listedEmails : [],
          message: inviteMessage,
        });
        if (result.ok === false) {
          if (mustStayApart()) {
            keepChangedAnswers(saved.send && listedEmails.length > 0);
            return;
          }
          setIsPublishing(false);
          if (unmailedRows.length === 0) {
            goOnAsRule(attempted, state.inviteAttempt?.sent ?? []);
          }
          if (result.reason === "loggedOut") {
            openLogin({ variant: "default", nextPath: loginReturnPath });
            return;
          }
          showBanner(
            publishCopy.publishBannerTitle,
            result.reason === "removalFailed"
              ? publishCopy.changesNotSaved
              : publishCopy.connectionLost,
          );
          return;
        }
        const settled =
          result.failedEmails.length === 0 && result.unknownEmails.length === 0;
        if (!settled) {
          if (mustStayApart()) {
            keepChangedAnswers(true);
            return;
          }
          setIsPublishing(false);
          const unsent = [...result.failedEmails, ...result.unknownEmails];
          goOnAsRule(
            attempted.filter((email) => listedEmails.includes(email)),
            listedEmails.filter((email) => !unsent.includes(email)),
            result.failedEmails,
          );
          if (result.unknownEmails.length > 0) {
            showBanner(
              publishCopy.publishBannerTitle,
              result.listLost
                ? publishCopy.connectionLost
                : publishCopy.invitesStillSending,
            );
            return;
          }
          showInvitesNotSentBanner(result.failedEmails, result.limitMessage);
          return;
        }
        await finish({ ...saved, invited: saved.send ? listedEmails : [] });
      };

      if (payloadResult === null) {
        await settleInvites({ ruleId: editingId, newRule: false, send: true });
        return;
      }

      const { title, summary, communityPlace } = payloadResult;
      let ruleDocument = payloadResult.document;
      let savedVersion = publishedRuleVersion({
        title,
        summary,
        document: ruleDocument,
      });
      /** The Rule was saved without its logo, and what is kept here follows. */
      const leaveOutLogo = () => {
        const { communityAvatarUrl: _gone, ...rest } = ruleDocument;
        ruleDocument = rest;
        savedVersion = publishedRuleVersion({ title, summary, document: rest });
        const version = answersVersion({
          ...prepared.state,
          communityAvatarUrl: undefined,
        });
        finishedVersions.push(version);
        savedVersions.push(version);
      };

      if (editingId.length > 0) {
        const check = await checkBeforeSave({
          ruleId: editingId,
          startedFrom: state.editingRuleVersion,
          sending: savedVersion,
        });
        if (check.outcome === "stopped") {
          setIsPublishing(false);
          return;
        }
        if (isNotTheirRule && check.outcome === "maySave") {
          setIsPublishing(false);
          showBanner(
            publishCopy.publishBannerTitle,
            publishCopy.changesNotSaved,
          );
          return;
        }
        const previous = readLastPublishedRule();
        const sameRule = previous?.id === editingId ? previous : null;
        const alreadyStored =
          sendUnfinished &&
          check.outcome === "maySave" &&
          check.version === savedVersion &&
          // The version leaves out the kind and the place, and the kept copy
          // does not have the picked place.
          !communityPlace &&
          sameRule !== null &&
          canonicalJson(withoutHowToSuggestChanges(sameRule.document)) ===
            canonicalJson(ruleDocument);
        const updateResult: Awaited<ReturnType<typeof updatePublishedRule>> =
          check.outcome === "loggedOut"
            ? ({ ok: false, status: 401, error: "" } as const)
            : alreadyStored
              ? ({ ok: true } as const)
              : await updatePublishedRule(editingId, {
                  title,
                  summary: summary ?? null,
                  document: ruleDocument,
                  ...(communityPlace ? { communityPlace } : {}),
                });
        if (updateResult.ok === true) {
          if (!alreadyStored) {
            const { logoRemoved } = updateResult;
            if (logoRemoved) leaveOutLogo();
            writeLastPublishedRule({
              id: editingId,
              title,
              summary: summary ?? null,
              document: ruleDocument,
              ...(sameRule?.finishedAt
                ? { finishedAt: sameRule.finishedAt }
                : {}),
              agreement: {
                ...(sameRule?.agreement ?? emptyRuleAgreement()),
                changed: updateResult.agreementChanged === true,
              },
              ...(ownerEmail ? { ownerEmail } : {}),
              ...(isGuest
                ? { guestBanner: GUEST_COMPLETED_BANNER.claimHint }
                : {}),
            });
            // Or the next edit would warn about this save.
            ruleVersion = savedVersion;
            updateState({
              ...logoLeftOut(logoRemoved),
              editingRuleVersion: savedVersion,
            });
          }
          if (isGuest) onGuestPublished?.({ skippedInvites: false });
          await settleInvites({
            ruleId: editingId,
            newRule: sendUnfinished && state.inviteAttempt?.newRule !== false,
            // Saving an edit passes no options and must not mail anyone.
            send: !isGuest && opts?.skipInvites === false,
          });
          return;
        }
        // A leftover id must not block a new Rule. This browser cannot update
        // that id, so publish a new one instead of pretending the edit saved.
        // An unfinished send proves the Rule is theirs: they are logged out.
        const guestCannotUpdate =
          isGuest &&
          (updateResult.status === 401 ||
            updateResult.status === 403 ||
            updateResult.status === 404);
        // An account's Rule is no leftover: its owner is logged out, and a new
        // Rule would hold the changes while theirs silently misses them. A
        // fresh copy has an account too, but nothing has named its owner yet.
        const needsOwner =
          guestCannotUpdate &&
          Boolean(sameRule?.ownerEmail || sameRule?.copiedFromTitle);
        if (!guestCannotUpdate || sendUnfinished || needsOwner) {
          setIsPublishing(false);
          if (
            updateResult.status === 401 ||
            needsOwner ||
            (isGuest && sendUnfinished)
          ) {
            openLogin({
              variant: "default",
              nextPath: loginReturnPath,
            });
            return;
          }
          const copy = saveRefusalCopy(updateResult, ruleDocument);
          showBanner(copy.title, copy.message);
          return;
        }
      }

      const wantedEmails = skipInvites ? [] : listedEmails;
      const stakeholderEmails = isGuest ? [] : wantedEmails;
      const skippedGuestInvites = isGuest && wantedEmails.length > 0;

      if (!isGuest) updateState({ lastFinish: finished });
      const publishResult = await publishRule(
        {
          title,
          summary,
          document: ruleDocument,
          ...(communityPlace ? { communityPlace } : {}),
          ...(stakeholderEmails.length > 0
            ? { stakeholderEmails, inviteMessage }
            : {}),
          ...guestPress,
          ...(isGuest || draftUnread
            ? {}
            : { draft: { revision: sourceRevision, answers: finished } }),
        },
        sessionUser?.id,
      );
      if (publishResult.ok === true) {
        const failedEmails = publishResult.failedEmails ?? [];
        const { kept, logoRemoved } = publishResult;
        if (logoRemoved) leaveOutLogo();
        const guestBanner: GuestCompletedBanner | undefined = isGuest
          ? skippedGuestInvites
            ? GUEST_COMPLETED_BANNER.invitesSkipped
            : GUEST_COMPLETED_BANNER.claimHint
          : undefined;
        writeLastPublishedRule({
          id: publishResult.id,
          title: kept ? publishResult.title : title,
          summary: kept ? kept.summary : (summary ?? null),
          document: kept ? kept.document : ruleDocument,
          ...(publishResult.createdAt
            ? { finishedAt: publishResult.createdAt }
            : {}),
          agreement: kept?.agreement ?? emptyRuleAgreement(),
          ...(ownerEmail ? { ownerEmail } : {}),
          ...(guestBanner ? { guestBanner } : {}),
        });
        ruleVersion = savedVersion;
        const saved = { ruleId: publishResult.id, newRule: true };
        if (publishResult.alreadySaved) {
          await settleInvites({
            ...saved,
            send: stakeholderEmails.length > 0,
            logoRemoved,
          });
          return;
        }
        if (failedEmails.length > 0) {
          if (!mountedRef.current || answersChangedSince()) {
            keepChangedAnswers(true);
            return;
          }
          setIsPublishing(false);
          dropCardWords();
          updateState({
            ...logoLeftOut(logoRemoved),
            editingPublishedRuleId: publishResult.id,
            editingRuleVersion: savedVersion,
            failedInviteEmails: failedEmails,
            inviteAttempt: {
              emails: stakeholderEmails,
              newRule: true,
              sent: stakeholderEmails.filter(
                (email) => !failedEmails.includes(email),
              ),
            },
          });
          showInvitesNotSentBanner(failedEmails);
          return;
        }
        if (isGuest) {
          onGuestPublished?.({ skippedInvites: skippedGuestInvites });
        }
        await finish({ ...saved, invited: stakeholderEmails });
        return;
      }
      setIsPublishing(false);
      if (!mountedRef.current) return;
      if (publishResult.status === 401 || publishResult.isOtherAccount) {
        openLogin({
          variant: isGuest ? "keepRule" : "default",
          nextPath: isGuest ? createFlowStepPath("completed") : loginReturnPath,
        });
        return;
      }
      if (
        stakeholderEmails.length > 0 &&
        saveOutcomeUnknown(publishResult) &&
        !answersChangedSince()
      ) {
        updateState({
          inviteAttempt: {
            emails: uniqueInviteEmails([
              ...attemptedBefore,
              ...stakeholderEmails,
            ]),
            newRule: true,
          },
        });
      }
      const copy = saveRefusalCopy(publishResult, ruleDocument);
      showBanner(copy.title, copy.message);
    },
    [
      shownState,
      openFinished,
      openLogin,
      updateState,
      loginReturnPath,
      sessionUser,
      settledLogo,
      checkBeforeSave,
      onGuestPublished,
      onPublished,
      onInvitesSent,
      showBanner,
      showInvitesNotSentBanner,
      showNoRoom,
    ],
  );

  const clearPublishBanner = useCallback((message: string | null) => {
    if (message === null) setPublishBannerTitle(null);
    setPublishBannerMessage(message);
  }, []);

  return {
    publishBannerTitle,
    publishBannerMessage,
    setPublishBannerMessage: clearPublishBanner,
    isPublishing: isPublishing || (isOpening && !isOpeningLate),
    finalize,
  };
}
