"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  clearAnonymousCreateFlowStorage,
  clearTransferPendingFlag,
  hasTransferPendingFlag,
  readAnonymousCreateFlowState,
} from "./utils/anonymousDraftStorage";
import { useCreateFlow } from "./context/CreateFlowContext";
import { parseCreateFlowScreenFromPathname } from "./utils/flowSteps";
import { loadServerDraft, saveDraftToServer } from "../../../lib/create/api";
import {
  createFlowStateHasProgress,
  sameCreateFlowDraftSnapshot,
} from "../../../lib/create/draftHydrationUtils";
import type { CreateFlowState } from "./types";
import messages from "../../../messages/en/index";
import Alert from "../../components/modals/Alert";

import { isBackendSyncEnabled } from "../../../lib/create/backendSyncEnabled";
import { flushPendingCommunityAvatar } from "../../../lib/create/flushPendingCommunityAvatar";

function buildPayloadWithStep(
  base: CreateFlowState,
  pathname: string | null,
): CreateFlowState {
  const step =
    parseCreateFlowScreenFromPathname(pathname ?? null) ?? undefined;
  return {
    ...base,
    ...(step ? { currentStep: step } : {}),
  };
}

/**
 * After a login link, `?syncDraft=1` or the pending flag asks for the browser
 * draft to move into the account. The flag is only set in the browser that
 * asked for the link, so flag plus `syncDraft` means this draft is the newer
 * copy of what the link carried. Any other mix of two different drafts keeps
 * both: an account holds one draft, and saving here would erase it.
 */
export function PostLoginDraftTransfer({
  sessionUser,
}: {
  sessionUser: { id: string; email: string } | null | undefined;
}) {
  const { replaceState, interactionTouched } = useCreateFlow();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const syncDraft = searchParams.get("syncDraft");
  const [hasSaveFailed, setHasSaveFailed] = useState(false);
  const attemptedRef = useRef(false);
  const mountedRef = useRef(false);
  // The transfer outlives a step change, so it reads where the person is now.
  const latestRef = useRef({
    pathname,
    router,
    searchParams,
    interactionTouched,
  });
  useEffect(() => {
    latestRef.current = { pathname, router, searchParams, interactionTouched };
  });

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (sessionUser == null) return;
    const isFromLink = syncDraft === "1";
    if (!isFromLink && !hasTransferPendingFlag()) return;
    if (attemptedRef.current) return;

    attemptedRef.current = true;

    const stripSyncDraft = () => {
      const latest = latestRef.current;
      const params = new URLSearchParams(latest.searchParams.toString());
      if (!latest.pathname || !params.has("syncDraft")) return;
      params.delete("syncDraft");
      const q = params.toString();
      latest.router.replace(q ? `${latest.pathname}?${q}` : latest.pathname);
    };

    void (async () => {
      const stored = readAnonymousCreateFlowState();
      const local = createFlowStateHasProgress(stored) ? stored : null;
      let account: CreateFlowState | null = null;

      if (!local || !isFromLink || !hasTransferPendingFlag()) {
        const loaded = await loadServerDraft();
        if (!mountedRef.current) return;
        if (loaded.ok === false) {
          attemptedRef.current = false;
          // Profile says the load failed. An empty step here would invite
          // answers that later replace the draft nobody could read.
          if (isFromLink) latestRef.current.router.replace("/profile");
          return;
        }
        account =
          loaded.draft && createFlowStateHasProgress(loaded.draft)
            ? loaded.draft
            : null;

        if (local && account && !sameCreateFlowDraftSnapshot(local, account)) {
          clearTransferPendingFlag();
          // Continue on Profile asks before it replaces the browser draft.
          if (isFromLink) latestRef.current.router.replace("/profile");
          return;
        }
      }

      const source = local ?? account;
      if (!source) {
        clearTransferPendingFlag();
        stripSyncDraft();
        attemptedRef.current = false;
        return;
      }

      let transferred = buildPayloadWithStep(
        source,
        latestRef.current.pathname,
      );
      let hasStagedAvatar = false;

      if (local) {
        const flushed = await flushPendingCommunityAvatar();
        if (!mountedRef.current) return;
        hasStagedAvatar = flushed.status === "failed";
        if (flushed.status === "uploaded") {
          transferred = { ...transferred, communityAvatarUrl: flushed.url };
        }

        if (isBackendSyncEnabled()) {
          const saveResult = await saveDraftToServer(transferred);
          if (!mountedRef.current) return;
          if (saveResult.ok === false) {
            setHasSaveFailed(true);
            attemptedRef.current = false;
            return;
          }
        }
      }

      setHasSaveFailed(false);
      clearAnonymousCreateFlowStorage({
        preservePendingAvatar: hasStagedAvatar,
      });
      const keepsScreenAnswers =
        local != null || latestRef.current.interactionTouched;
      replaceState((prev) => {
        if (!keepsScreenAnswers) return transferred;
        // Answers given while the draft was on its way are newer than it.
        const next = { ...transferred, ...prev };
        const communityAvatarUrl =
          transferred.communityAvatarUrl?.trim() ||
          prev.communityAvatarUrl?.trim();
        return communityAvatarUrl ? { ...next, communityAvatarUrl } : next;
      });
      stripSyncDraft();
    })();
  }, [sessionUser, pathname, syncDraft, replaceState]);

  if (!hasSaveFailed) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[150] flex justify-center px-5 md:bottom-6">
      <div className="pointer-events-auto w-full max-w-[640px]">
        <Alert
          type="banner"
          status="danger"
          size="s"
          title={messages.create.topNav.draftSaveBannerTitle}
          description={messages.create.topNav.draftSaveBannerDescription}
          hasLeadingIcon
          onClose={() => {
            setHasSaveFailed(false);
          }}
          className="w-full"
        />
      </div>
    </div>
  );
}
