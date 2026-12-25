"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { CreateFlowState } from "./types";
import {
  createFlowStateHasKeys,
  createFlowStateHasProgress,
} from "../../../lib/create/draftHydrationUtils";
import {
  hasTransferPendingFlag,
  readAnonymousCreateFlowState,
} from "./utils/anonymousDraftStorage";
import { useCreateFlow } from "./context/CreateFlowContext";
import { loadServerDraft } from "../../../lib/create/api";
import messages from "../../../messages/en/index";
import Alert from "../../components/modals/Alert";
import {
  isValidStep,
  isCreateFlowTemplatesPickerPath,
  parseCreateFlowScreenFromPathname,
} from "./utils/flowSteps";
import {
  hasFreshEntryPending,
  hasTemplateApplyLatch,
  clearTemplateApplyLatch,
} from "./utils/prepareFreshCreateFlowEntry";

import { isBackendSyncEnabled } from "../../../lib/create/backendSyncEnabled";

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
 * {@link prepareFreshCreateFlowEntry} (Create rule / new template entry) clears
 * local + deletes the server draft when sync is on.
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
    readEarlyText,
    waitForAccountDraft,
  } = useCreateFlow();
  const touchedRef = useRef(interactionTouched);
  touchedRef.current = interactionTouched;

  const [loadingHydration, setLoadingHydration] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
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
      return;
    }

    const userId = sessionUser.id;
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
    // unsaved keystrokes immediately.
    if (createFlowStateHasProgress(readAnonymousCreateFlowState())) {
      finishedUserIdRef.current = userId;
      return;
    }

    const urlStep = parseCreateFlowScreenFromPathname(pathname ?? null);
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
    if (touchedRef.current && !readEarlyText()) {
      finishedUserIdRef.current = userId;
      return;
    }

    let cancelled = false;
    setLoadingHydration(true);
    const stopWaiting = waitForAccountDraft();
    setLoadFailed(false);

    void (async () => {
      try {
        const loaded = await loadServerDraft();
        if (cancelled) return;
        // Not finished: an empty step here does not mean the account has no draft.
        if (loaded.ok === false) {
          setLoadFailed(true);
          return;
        }
        const serverDraft = loaded.draft;

        const early = readEarlyText();
        if (touchedRef.current && !early) {
          finishedUserIdRef.current = userId;
          return;
        }

        if (serverDraft != null && createFlowStateHasKeys(serverDraft)) {
          const next = serverDraft as CreateFlowState;
          replaceState({ ...next, ...early });
          const saved = next.currentStep;
          // Someone still typing here is not moved to another step.
          if (!early && saved && isValidStep(saved)) {
            const urlStep = parseCreateFlowScreenFromPathname(pathname ?? null);
            if (urlStep !== saved) {
              router.replace(`/create/${saved}`);
            }
          }
        }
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
    readEarlyText,
    pathname,
    router,
    freshEntryPending,
    attempt,
    waitForAccountDraft,
  ]);

  if (loadFailed) {
    const copy = messages.create.draftHydration;
    return (
      <Alert
        type="toast"
        status="danger"
        title={copy.loadFailedTitle}
        description={copy.loadFailedDescription}
        // Once this browser holds answers, trying again would not replace them.
        actionLabel={interactionTouched ? undefined : copy.loadFailedRetry}
        onAction={() => setAttempt((n) => n + 1)}
        onClose={() => setLoadFailed(false)}
      />
    );
  }

  if (!loadingHydration) return null;

  return (
    <Alert
      type="toast"
      status="default"
      title={messages.create.draftHydration.loadingSavedProgress}
      hasBodyText={false}
      hasLeadingIcon={false}
      hasTrailingIcon={false}
    />
  );
}
