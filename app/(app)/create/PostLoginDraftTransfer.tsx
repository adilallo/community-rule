"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  areInvitesPending,
  clearAnonymousCreateFlowStorage,
  clearTransferPendingFlag,
  hasTransferPendingFlag,
  isPendingTransfer,
  readAnonymousCreateFlowState,
  readAnonymousCreateFlowStateUntracked,
} from "./utils/anonymousDraftStorage";
import { useCreateFlow } from "./context/CreateFlowContext";
import {
  CREATE_FLOW_DRAFT_SAVE_QUERY,
  CREATE_FLOW_LINK_REVISION_QUERY,
  CREATE_FLOW_SYNC_DRAFT_QUERY,
  CREATE_FLOW_SYNC_DRAFT_VALUE,
  createFlowStepPath,
} from "./utils/createFlowPaths";
import { trackDraftTransfer } from "./utils/draftTransferRun";
import {
  draftStepAfterLink,
  draftStepToKeep,
  parseCreateFlowScreenFromPathname,
} from "./utils/flowSteps";
import { loadServerDraft, saveDraftToServer } from "../../../lib/create/api";
import {
  createFlowStateHasProgress,
  sameCreateFlowDraftSnapshot,
} from "../../../lib/create/draftHydrationUtils";
import { mergeIntoAccountDraft } from "../../../lib/create/mergeIntoAccountDraft";
import { clearCardWordsSavedFor } from "./utils/openCardStorage";
import { dropSavedGuestDraft } from "./utils/openDraftCopy";
import {
  mayTouchCardWordsSavedFor,
  takeBackCardWordsOf,
} from "./utils/savedDraftWords";
import {
  clearAccountDraftUnread,
  isAccountDraftUnread,
  markAccountDraftUnread,
} from "./utils/unreadAccountDraft";
import type { CreateFlowState } from "./types";
import messages from "../../../messages/en/createFlow";
import { CreateFlowToast } from "./context/CreateFlowToastContext";

import { isBackendSyncEnabled } from "../../../lib/create/backendSyncEnabled";
import { flushPendingCommunityAvatar } from "../../../lib/create/flushPendingCommunityAvatar";
import { readLogoDraft } from "../../../lib/create/logoDraft";
import { clearPendingCommunityAvatarFile } from "../../../lib/create/pendingCommunityAvatarUpload";

function buildPayloadWithStep(
  base: CreateFlowState,
  pathname: string | null,
): CreateFlowState {
  const step =
    draftStepToKeep(
      parseCreateFlowScreenFromPathname(pathname ?? null),
      base,
    ) ?? undefined;
  return {
    ...base,
    ...(step ? { currentStep: step } : {}),
  };
}

/**
 * After a login link, `?syncDraft=1` or the pending flag asks for the browser
 * draft to move into the account. Only a flag that names this very link means
 * the browser draft is the newer copy of what the link carried. A flag alone
 * proves nothing: it can wait for another link, sent to another address. Any
 * other mix of two different drafts keeps both, because an account holds one
 * draft and saving here would erase it. The server has the last word: another
 * device can save between the link and this.
 *
 * The browser that asked for the link goes on to the last step reached there.
 */
export function PostLoginDraftTransfer({
  sessionUser,
  onSendInvites,
}: {
  sessionUser: { id: string; email: string } | null | undefined;
  /** The login was for Send invitations, and the draft is in the account. */
  onSendInvites?: () => void;
}) {
  const {
    replaceState,
    updateState,
    interactionTouched,
    waitForAccountDraft,
    setDraftSource,
  } = useCreateFlow();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const syncDraft = searchParams.get(CREATE_FLOW_SYNC_DRAFT_QUERY);
  const saveId = searchParams.get(CREATE_FLOW_DRAFT_SAVE_QUERY);
  const linkRevision = searchParams.get(CREATE_FLOW_LINK_REVISION_QUERY);
  const [hasSaveFailed, setHasSaveFailed] = useState(false);
  const [isLoadingAccount, setIsLoadingAccount] = useState(false);
  const attemptedRef = useRef(false);
  const mountedRef = useRef(false);
  // The transfer outlives a step change, so it reads where the person is now.
  const latestRef = useRef({
    pathname,
    router,
    searchParams,
    interactionTouched,
    onSendInvites,
  });
  useEffect(() => {
    latestRef.current = {
      pathname,
      router,
      searchParams,
      interactionTouched,
      onSendInvites,
    };
  });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  /** Path of the step the draft goes on at, until that page is open. */
  const movingToRef = useRef<string | null>(null);
  useEffect(() => {
    movingToRef.current = null;
  }, [pathname]);

  /** Set while this page is on its way to Profile. */
  const stopWaitingRef = useRef<(() => void) | null>(null);
  useEffect(
    () => () => {
      stopWaitingRef.current?.();
      stopWaitingRef.current = null;
    },
    [pathname],
  );

  useEffect(() => {
    if (sessionUser == null) return;
    const isFromLink = syncDraft === CREATE_FLOW_SYNC_DRAFT_VALUE;
    if (!isFromLink && !hasTransferPendingFlag()) return;
    if (attemptedRef.current) return;

    const userId = sessionUser.id;
    attemptedRef.current = true;
    const releaseWait = waitForAccountDraft();
    const stopWaiting = () => {
      releaseWait();
      setIsLoadingAccount(false);
    };

    const stripSyncDraft = () => {
      const latest = latestRef.current;
      const params = new URLSearchParams(latest.searchParams.toString());
      const path = movingToRef.current ?? latest.pathname;
      if (!path || !params.has(CREATE_FLOW_SYNC_DRAFT_QUERY)) return;
      params.delete(CREATE_FLOW_SYNC_DRAFT_QUERY);
      params.delete(CREATE_FLOW_DRAFT_SAVE_QUERY);
      params.delete(CREATE_FLOW_LINK_REVISION_QUERY);
      const q = params.toString();
      latest.router.replace(q ? `${path}?${q}` : path);
    };

    const goToProfile = () => {
      // Released now, an empty review would go to the first step instead.
      stopWaitingRef.current = stopWaiting;
      latestRef.current.router.replace("/profile");
    };

    const keepBoth = () => {
      clearTransferPendingFlag();
      // Continue on Profile asks before it replaces the browser draft.
      if (isFromLink) goToProfile();
    };

    const openLastStep = (stored: CreateFlowState) => {
      const latest = latestRef.current;
      if (latest.pathname !== pathname || latest.interactionTouched) return;
      const step = draftStepAfterLink(
        parseCreateFlowScreenFromPathname(pathname),
        stored,
      );
      if (!step) return;
      movingToRef.current = createFlowStepPath(step);
      // With the link's marker, so a failed save can be tried again there.
      latest.router.replace(
        createFlowStepPath(step, Object.fromEntries(latest.searchParams)),
      );
    };

    const transfer = async () => {
      // Read before the page writes its own step into the draft.
      const stored = readAnonymousCreateFlowState();
      const local = createFlowStateHasProgress(stored) ? stored : null;
      let account: CreateFlowState | null = null;
      const isOwnLink = isFromLink && isPendingTransfer(saveId);
      /** Whether the last answer about the draft came for this account. */
      let mayTouchWords = false;

      // Start a new Rule, or another Rule opened, also in another tab. Neither
      // this draft, its logo nor the revision it replaces may go onto that one.
      const draftBefore = readLogoDraft();
      const hasMovedOn = () => {
        if (readLogoDraft() === draftBefore) return false;
        stripSyncDraft();
        return true;
      };

      if (!local || !isOwnLink || isAccountDraftUnread(userId)) {
        setIsLoadingAccount(true);
        if (!local) markAccountDraftUnread(userId);
        const loaded = await loadServerDraft(userId);
        if (loaded.ok) dropSavedGuestDraft(userId, loaded.draft);
        mayTouchWords = loaded.ok && (await mayTouchCardWordsSavedFor(userId));
        if (!mountedRef.current) return;
        // Saved, or started over, while this was on its way: it is out of date.
        if (local ? hasMovedOn() : !isAccountDraftUnread(userId)) return;
        if (loaded.ok === false) {
          attemptedRef.current = false;
          // Profile says the load failed. An empty step here would invite
          // answers that later replace the draft nobody could read.
          if (isFromLink) goToProfile();
          return;
        }
        if (mayTouchWords && loaded.draft === null) {
          clearCardWordsSavedFor(userId);
        }
        account =
          loaded.draft && createFlowStateHasProgress(loaded.draft)
            ? loaded.draft
            : null;

        if (local && account && !sameCreateFlowDraftSnapshot(local, account)) {
          keepBoth();
          return;
        }
      }

      if (local && isOwnLink) openLastStep(local);

      const source = local ?? account;
      if (!source) {
        clearTransferPendingFlag();
        clearAccountDraftUnread();
        stripSyncDraft();
        attemptedRef.current = false;
        return;
      }

      let transferred = buildPayloadWithStep(
        source,
        movingToRef.current ?? latestRef.current.pathname,
      );
      let hasStagedAvatar = false;
      let uploadedLogo: string | null = null;
      let serverDraftRevision = account?.serverDraftRevision;

      if (local) {
        // The step already shows this draft, so it need not wait for the save.
        stopWaiting();
        const flushed = await flushPendingCommunityAvatar(userId);
        if (!mountedRef.current || hasMovedOn()) return;
        hasStagedAvatar = flushed.status === "failed";
        if (flushed.status === "uploaded") {
          uploadedLogo = flushed.url;
          transferred = { ...transferred, communityAvatarUrl: flushed.url };
        }

        if (isBackendSyncEnabled()) {
          const replaces =
            account?.serverDraftRevision ??
            (isOwnLink ? linkRevision : null) ??
            local.serverDraftRevision;
          const saveResult = await saveDraftToServer(
            { ...transferred, serverDraftRevision: replaces },
            userId,
          );
          mayTouchWords =
            saveResult.ok && (await mayTouchCardWordsSavedFor(userId));
          if (!mountedRef.current || hasMovedOn()) return;
          if (saveResult.ok === false) {
            if (saveResult.anotherDraft) {
              keepBoth();
              return;
            }
            // The link leaves the address with the next step. Save and exit
            // would then take the link's own save for another draft.
            updateState({ serverDraftRevision: replaces });
            setHasSaveFailed(true);
            attemptedRef.current = false;
            return;
          }
          serverDraftRevision = saveResult.revision;
        }
      }

      setHasSaveFailed(false);
      const hasNewAnswers = latestRef.current.interactionTouched;
      let answersNow = readAnonymousCreateFlowStateUntracked();
      // Picked before the link was asked for. Only its address is new.
      if (uploadedLogo && answersNow.communityAvatarUrl === uploadedLogo) {
        answersNow = {
          ...answersNow,
          communityAvatarUrl: local?.communityAvatarUrl,
        };
      }
      const mustSendInvites =
        Boolean(local) &&
        isFromLink &&
        !hasNewAnswers &&
        areInvitesPending(saveId, answersNow);
      if (mayTouchWords) {
        // The account took this draft as a new one: an earlier one is gone.
        const isNew = !account && !local?.serverDraftRevision;
        if (isNew) clearCardWordsSavedFor(userId);
        else takeBackCardWordsOf(source, userId);
      }
      clearAnonymousCreateFlowStorage({
        // The same draft goes on, maybe with a logo still on its way up.
        preservePendingAvatar: true,
      });
      if (!hasStagedAvatar) void clearPendingCommunityAvatarFile();
      // The storage above held the flag for a draft nobody has read. A press
      // before the page has the draft would save over it.
      flushSync(() => {
        if (!local && !hasNewAnswers) setDraftSource("account");
        replaceState((prev) => {
          // Answers given while the draft was on its way are newer than it.
          if (!local) {
            return hasNewAnswers
              ? mergeIntoAccountDraft(transferred, prev, sessionUser.email)
              : transferred;
          }
          const next = { ...transferred, ...prev, serverDraftRevision };
          const communityAvatarUrl =
            transferred.communityAvatarUrl?.trim() ||
            prev.communityAvatarUrl?.trim();
          return communityAvatarUrl ? { ...next, communityAvatarUrl } : next;
        });
      });
      stripSyncDraft();
      if (mustSendInvites) latestRef.current.onSendInvites?.();
    };

    trackDraftTransfer(
      transfer().finally(() => {
        if (stopWaitingRef.current !== stopWaiting) stopWaiting();
      }),
    );
  }, [
    sessionUser,
    pathname,
    syncDraft,
    saveId,
    linkRevision,
    replaceState,
    updateState,
    waitForAccountDraft,
    setDraftSource,
  ]);

  if (isLoadingAccount) {
    return (
      <CreateFlowToast
        status="default"
        title={messages.create.draftHydration.loadingSavedProgress}
        hasBodyText={false}
        hasLeadingIcon={false}
        hasTrailingIcon={false}
      />
    );
  }

  if (!hasSaveFailed) return null;

  return (
    <CreateFlowToast
      status="danger"
      title={messages.create.topNav.draftSaveBannerTitle}
      description={messages.create.topNav.draftSaveBannerDescription}
      onClose={() => {
        setHasSaveFailed(false);
      }}
    />
  );
}
