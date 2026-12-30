"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { draftCopyNow } from "../../../../lib/create/draftAccount";
import { forgetRemovedCommunityAvatar } from "../../../../lib/create/flushPendingCommunityAvatar";
import { readLogoDraft } from "../../../../lib/create/logoDraft";
import {
  useBeforeUnloadGuard,
  useLogoUpload,
  type LogoUpload,
  type UploadedLogo,
} from "../../../hooks";
import type { CreateFlowState } from "../types";
import { isStoredDraftTakenAway } from "../utils/anonymousDraftStorage";
import {
  addToCommunityCardVisitBefore,
  readCommunityCardVisit,
  type CommunityCardVisit,
} from "../utils/communityCardVisit";
import { useCreateFlow } from "./CreateFlowContext";
import { useShownAccountId } from "./ShownAccountContext";

/** `answers` holds the logo that has just been stored, if there is one. */
export type SettledCommunityLogo =
  | { ok: true; answers: Partial<CreateFlowState> }
  | { ok: false };

interface CommunityLogoUploadContextValue extends Omit<
  LogoUpload,
  "settled" | "showNoRoom"
> {
  /** @returns False when a logo's upload or failure is on the screen already. */
  showNoRoom: () => boolean;
  /** Clears the draft's logo and stops one that is on its way. */
  remove: () => void;
  /** For what must not go out without a logo that is still being sent. */
  settled: () => Promise<SettledCommunityLogo>;
  /** Puts a failure away that the person has seen. */
  forgetFailure: () => void;
  /** Stops an upload that was started on this visit from the card. */
  cancelFromVisit: (_visit: CommunityCardVisit) => void;
}

const NO_UPLOAD: CommunityLogoUploadContextValue = {
  status: { kind: "idle" },
  busy: false,
  start: () => {},
  retry: () => {},
  cancel: () => {},
  showNoRoom: () => false,
  remove: () => {},
  settled: async () => ({ ok: true, answers: {} }),
  forgetFailure: () => {},
  cancelFromVisit: () => {},
};

const CommunityLogoUploadContext =
  createContext<CommunityLogoUploadContextValue>(NO_UPLOAD);

function logoAnswers({
  url,
  fileName,
}: UploadedLogo): Partial<CreateFlowState> {
  return {
    communityAvatarUrl: url,
    communityAvatarFileName: fileName,
    // The next review takes its color from the new photo.
    previewSurfaceColor: undefined,
  };
}

/** Holds the logo's upload above the steps, so it goes on from one to the next. */
export function CommunityLogoUploadProvider({
  children,
}: {
  children: ReactNode;
}) {
  const { draftRead, markCreateFlowInteraction, updateState } = useCreateFlow();
  const draftRef = useRef("");
  const visitRef = useRef<CommunityCardVisit | null>(null);

  const store = useCallback(
    (logo: UploadedLogo) => {
      const answers = logoAnswers(logo);
      const visit = readCommunityCardVisit();
      // Picked before the logo step was opened from the card: Back keeps it.
      if (visit && visit !== visitRef.current) {
        addToCommunityCardVisitBefore("community-upload", answers);
      }
      updateState(answers, { typed: true });
    },
    [updateState],
  );
  const userId = useShownAccountId();
  const startedWithoutDraftRef = useRef(false);
  const startedEarlyRef = useRef<{ copy: string; draft: string } | null>(null);
  const openedDraftRef = useRef<string | null>(null);
  useEffect(() => {
    openedDraftRef.current = draftRead ? readLogoDraft() : null;
  }, [draftRead]);
  /** Changes when another tab ends the draft, but not for a logo picked since. */
  const readOwner = useCallback(() => {
    if (isStoredDraftTakenAway() && !startedWithoutDraftRef.current) {
      return "none";
    }
    const draft = readLogoDraft();
    const early = startedEarlyRef.current;
    if (!early) return draft;
    // Picked before the page knew whose draft it shows: it is for that one.
    const isForOpened =
      openedDraftRef.current === null
        ? draftCopyNow() !== early.copy || draft === early.draft
        : draft === openedDraftRef.current;
    return isForOpened ? "opened" : draft;
  }, []);
  const { status, busy, start, retry, cancel, showNoRoom, settled } =
    useLogoUpload({ onUploaded: store, readOwner, userId });
  useBeforeUnloadGuard(busy);

  const hasFailed = status.kind === "failed";
  // A failure of a draft that is no longer here says nothing about this one.
  useEffect(() => {
    if (hasFailed && readOwner() !== draftRef.current) cancel();
  });
  const hasFailedRef = useRef(hasFailed);
  useEffect(() => {
    hasFailedRef.current = hasFailed;
  }, [hasFailed]);
  const busyRef = useRef(busy);
  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);

  const setOwner = useCallback(() => {
    startedWithoutDraftRef.current = isStoredDraftTakenAway();
    startedEarlyRef.current = draftRead
      ? null
      : { copy: draftCopyNow(), draft: readLogoDraft() };
    draftRef.current = readOwner();
  }, [draftRead, readOwner]);

  const startForDraft = useCallback(
    (file: File) => {
      markCreateFlowInteraction();
      setOwner();
      visitRef.current = readCommunityCardVisit();
      start(file);
    },
    [markCreateFlowInteraction, setOwner, start],
  );

  const showNoRoomForDraft = useCallback(() => {
    if (!busyRef.current) setOwner();
    showNoRoom();
    return !busyRef.current && !hasFailedRef.current;
  }, [setOwner, showNoRoom]);

  const remove = useCallback(() => {
    markCreateFlowInteraction();
    cancel();
    forgetRemovedCommunityAvatar();
    updateState({
      communityAvatarUrl: undefined,
      communityAvatarFileName: undefined,
      previewSurfaceColor: undefined,
    });
  }, [cancel, markCreateFlowInteraction, updateState]);

  const settledAnswers =
    useCallback(async (): Promise<SettledCommunityLogo> => {
      const outcome = await settled();
      if (outcome.kind === "failed") return { ok: false };
      return {
        ok: true,
        answers: outcome.kind === "added" ? logoAnswers(outcome) : {},
      };
    }, [settled]);

  const forgetFailure = useCallback(() => {
    if (hasFailedRef.current) cancel();
  }, [cancel]);

  const cancelFromVisit = useCallback(
    (visit: CommunityCardVisit) => {
      if (visitRef.current === visit) cancel();
    },
    [cancel],
  );

  const value = useMemo(
    () => ({
      status,
      busy,
      start: startForDraft,
      retry,
      cancel,
      showNoRoom: showNoRoomForDraft,
      remove,
      settled: settledAnswers,
      forgetFailure,
      cancelFromVisit,
    }),
    [
      status,
      busy,
      startForDraft,
      retry,
      cancel,
      showNoRoomForDraft,
      remove,
      settledAnswers,
      forgetFailure,
      cancelFromVisit,
    ],
  );

  return (
    <CommunityLogoUploadContext.Provider value={value}>
      {children}
    </CommunityLogoUploadContext.Provider>
  );
}

export function useCommunityLogoUpload(): CommunityLogoUploadContextValue {
  return useContext(CommunityLogoUploadContext);
}
