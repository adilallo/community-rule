"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { CreateFlowState, CreateFlowStep } from "./types";
import {
  createFlowStateHasKeys,
  createFlowStateHasProgress,
} from "../../../lib/create/draftHydrationUtils";
import { createFlowStateHasAnswers } from "../../../lib/create/finishedAnswers";
import { mergeIntoAccountDraft } from "../../../lib/create/mergeIntoAccountDraft";
import {
  hasTransferPendingFlag,
  readAnonymousCreateFlowState,
} from "./utils/anonymousDraftStorage";
import { useCreateFlow } from "./context/CreateFlowContext";
import { useAuthModal } from "../../contexts/AuthModalContext";
import { loadServerDraft } from "../../../lib/create/api";
import messages from "../../../messages/en/createFlow";
import { CreateFlowToast } from "./context/CreateFlowToastContext";
import { CREATE_ROUTES } from "./utils/createFlowPaths";
import {
  FIRST_STEP,
  isValidStep,
  isCreateFlowTemplatesPickerPath,
  parseCreateFlowScreenFromPathname,
} from "./utils/flowSteps";
import {
  hasFreshEntryPending,
  hasTemplateApplyLatch,
  clearTemplateApplyLatch,
} from "./utils/prepareFreshCreateFlowEntry";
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

import { isBackendSyncEnabled } from "../../../lib/create/backendSyncEnabled";

/** Steps the tool cards on Home open. */
const LINKED_STEPS: ReadonlySet<CreateFlowStep | null> = new Set([
  "membership-methods",
  "decision-approaches",
  "conflict-management",
]);

/**
 * When sync is on and the user is signed in, restore the server-side draft only
 * when there is no in-flight localStorage draft to defer to. localStorage is
 * the on-every-keystroke buffer (CreateFlowProvider mirrors state there for
 * everyone), so a refresh mid-flow already has the freshest data; pulling the
 * server draft on top would clobber unsaved keystrokes with a stale snapshot.
 *
 * Server draft becomes authoritative only when localStorage is empty — i.e.
 * fresh device, after explicit Save & Exit (which clears localStorage),
 * after Exit-from-completed clears local state, or after
 * {@link prepareFreshCreateFlowEntry} (Create rule, once the person agreed to
 * lose the draft) clears local + deletes the server draft when sync is on.
 *
 * The page is usable while that draft is on its way. Answers given meanwhile
 * are laid over it, and until it has been read they neither win over it nor
 * replace it ({@link markAccountDraftUnread}), across steps and reloads.
 *
 * Skips when `?syncDraft=1` or transfer-pending — {@link PostLoginDraftTransfer}
 * owns that path.
 */
export function SignedInDraftHydration({
  sessionUser,
  sessionResolved,
}: {
  sessionUser: { id: string; email: string } | null | undefined;
  sessionResolved: boolean;
}) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const syncDraftParam = searchParams.get("syncDraft");
  const {
    state,
    replaceState,
    interactionTouched,
    waitForAccountDraft,
    setDraftSource,
    accountDraftAttempt,
    loadAccountDraft,
  } = useCreateFlow();
  const { openLogin } = useAuthModal();
  const touchedRef = useRef(interactionTouched);
  touchedRef.current = interactionTouched;

  const [loadingHydration, setLoadingHydration] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const seenAttemptRef = useRef(accountDraftAttempt);
  const finishedUserIdRef = useRef<string | null>(null);
  const transferSeenRef = useRef(false);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  });
  const [freshEntryPending, setFreshEntryPending] = useState(false);

  // Poll the sessionStorage sentinel set by `prepareFreshCreateFlowEntrySync`.
  // Cheap because the gate is open within a few hundred ms in practice; the
  // poll stops as soon as the in-flight DELETE clears the flag.
  useEffect(() => {
    if (!hasFreshEntryPending()) return;
    setFreshEntryPending(true);
    const id = window.setInterval(() => {
      if (!hasFreshEntryPending()) {
        setFreshEntryPending(false);
        window.clearInterval(id);
      }
    }, 50);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!isBackendSyncEnabled()) return;
    if (!sessionResolved) return;
    if (sessionUser == null || sessionUser === undefined) {
      finishedUserIdRef.current = null;
      setDraftSource("browser");
      setLoadFailed(false);
      return;
    }

    const userId = sessionUser.id;
    if (seenAttemptRef.current !== accountDraftAttempt) {
      seenAttemptRef.current = accountDraftAttempt;
      finishedUserIdRef.current = null;
    }
    if (finishedUserIdRef.current === userId) return;

    if (syncDraftParam === "1" || hasTransferPendingFlag()) {
      transferSeenRef.current = true;
      return;
    }
    // The transfer has filled the page, but this browser's copy is written
    // after this runs. A second load would move the person to the saved step.
    if (
      transferSeenRef.current &&
      createFlowStateHasProgress(stateRef.current)
    ) {
      finishedUserIdRef.current = userId;
      return;
    }

    if (freshEntryPending) {
      return;
    }

    if (hasTemplateApplyLatch()) {
      finishedUserIdRef.current = userId;
      clearTemplateApplyLatch();
      return;
    }

    // Local draft wins over server: no fetch, no replaceState. The provider
    // already hydrated from localStorage at mount, so the user sees their
    // unsaved keystrokes immediately. Not so for answers given while an earlier
    // load was under way, unless they are changes to a finished Rule.
    // The first step shows the draft, so there a copy without an answer must
    // not hide the one in the account.
    const urlStep = parseCreateFlowScreenFromPathname(pathname ?? null);
    const onFirstStep = urlStep === FIRST_STEP;
    const browserDraft = readAnonymousCreateFlowState();
    const hasBrowserDraft = onFirstStep
      ? createFlowStateHasAnswers(browserDraft)
      : createFlowStateHasProgress(browserDraft);
    if (
      hasBrowserDraft &&
      (!isAccountDraftUnread(userId) || browserDraft.editingPublishedRuleId)
    ) {
      setLoadFailed(false);
      finishedUserIdRef.current = userId;
      return;
    }

    /** Owner “view published rule” shell — never merge server draft or redirect to `currentStep`. */
    if (urlStep === "completed") {
      return;
    }
    /**
     * Direct template preview is a new-rule entry, not “continue draft”.
     * Applying a saved `currentStep` here is what yanked Use without changes
     * past name / description / photo to stakeholders.
     */
    if (pathname?.includes("/create/review-template/")) {
      return;
    }
    if (isCreateFlowTemplatesPickerPath(pathname)) {
      return;
    }

    let cancelled = false;
    setLoadingHydration(true);
    const stopWaiting = waitForAccountDraft();
    setLoadFailed(false);
    markAccountDraftUnread(userId);

    void (async () => {
      try {
        const loaded = await loadServerDraft(userId);
        if (loaded.ok) dropSavedGuestDraft(userId, loaded.draft);
        const mayTouchWords =
          loaded.ok && (await mayTouchCardWordsSavedFor(userId));
        if (cancelled) return;
        // Not finished: an empty step here does not mean the account has no draft.
        if (loaded.ok === false) {
          setLoadFailed(true);
          setDraftSource("unread");
          // Without `syncDraft`: the step then loads the draft again and lays
          // the answers given meanwhile over it.
          if (loaded.loggedOut) {
            openLogin({
              variant: "default",
              nextPath: pathname ?? CREATE_ROUTES.createRoot,
            });
          }
          return;
        }
        // Saved, or started over, while this was on its way: it is out of date.
        if (!isAccountDraftUnread(userId)) {
          setDraftSource("browser");
          finishedUserIdRef.current = userId;
          return;
        }
        const serverDraft = loaded.draft;
        const hasNewAnswers = hasBrowserDraft || touchedRef.current;

        if (serverDraft != null && createFlowStateHasKeys(serverDraft)) {
          const next = serverDraft as CreateFlowState;
          if (mayTouchWords) takeBackCardWordsOf(next, userId);
          // On the page before the flag goes, or a press in between would save
          // the answers from before the load over this draft.
          flushSync(() => {
            setDraftSource(hasNewAnswers ? "browser" : "account");
            replaceState((prev) =>
              hasNewAnswers
                ? mergeIntoAccountDraft(next, prev, sessionUser.email)
                : next,
            );
          });
          const saved = next.currentStep;
          // Someone answering here is not moved to another step, and the first
          // step shows the draft instead. A step a public page links to stays
          // open too, but only `edit-rule` loads a finished Rule and warns.
          const openedFromLink =
            LINKED_STEPS.has(urlStep) && !next.editingPublishedRuleId;
          if (
            !hasNewAnswers &&
            !onFirstStep &&
            !openedFromLink &&
            saved &&
            isValidStep(saved)
          ) {
            if (urlStep !== saved) {
              router.replace(`/create/${saved}`);
            }
          }
        } else {
          if (mayTouchWords && serverDraft === null) {
            clearCardWordsSavedFor(userId);
          }
          setDraftSource("browser");
        }
        clearAccountDraftUnread();
        finishedUserIdRef.current = userId;
      } finally {
        if (!cancelled) {
          setLoadingHydration(false);
          stopWaiting();
        }
      }
    })();

    return () => {
      cancelled = true;
      stopWaiting();
    };
  }, [
    sessionResolved,
    sessionUser,
    syncDraftParam,
    replaceState,
    pathname,
    router,
    freshEntryPending,
    accountDraftAttempt,
    waitForAccountDraft,
    setDraftSource,
    openLogin,
  ]);

  if (loadFailed) {
    const copy = messages.create.draftHydration;
    const failedOn = parseCreateFlowScreenFromPathname(pathname ?? null);
    // Without the draft the first step would look like a new Rule, and an edit
    // like a Rule nobody has changed.
    const mustRetry =
      (failedOn === FIRST_STEP || failedOn === "edit-rule") &&
      !createFlowStateHasAnswers(state);
    return (
      <CreateFlowToast
        status="danger"
        title={copy.loadFailedTitle}
        description={copy.loadFailedDescription}
        actionLabel={copy.loadFailedRetry}
        onAction={loadAccountDraft}
        onClose={mustRetry ? undefined : () => setLoadFailed(false)}
        hasTrailingIcon={!mustRetry}
      />
    );
  }

  if (!loadingHydration) return null;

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
