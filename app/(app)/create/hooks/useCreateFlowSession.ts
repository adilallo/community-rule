"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  fetchAuthSession,
  type PendingGuestRuleForClient,
} from "../../../../lib/create/api";
import {
  isDraftAccountAwaited,
  isLastAccountUnchanged,
  leaveDraftCopy,
  offerServerAccount,
} from "../../../../lib/create/draftAccount";
import { openDraftCopy } from "../utils/openDraftCopy";

const ASK_AGAIN_MS = 3_000;

type SessionUser = { id: string; email: string };

/**
 * Who is logged in on Create, and with it which draft of this browser the page
 * uses. While a draft of an account may be stored here and the session cannot
 * be read, nobody knows whose page this is, so it asks again.
 *
 * @returns The user, `undefined` until known, the Rules that wait for a claim,
 *   and whether the answer takes longer because the session could not be read.
 *
 * @example
 * const { sessionUser, isAskingAgain } = useCreateFlowSession();
 */
export function useCreateFlowSession(): {
  sessionUser: SessionUser | null | undefined;
  pendingGuestRules: PendingGuestRuleForClient[];
  clearPendingGuestRules: () => void;
  isAskingAgain: boolean;
} {
  const [sessionUser, setSessionUser] = useState<
    SessionUser | null | undefined
  >(undefined);
  const [pendingGuestRules, setPendingGuestRules] = useState<
    PendingGuestRuleForClient[]
  >([]);
  const [isAskingAgain, setIsAskingAgain] = useState(false);
  const shownUserRef = useRef(sessionUser);
  useLayoutEffect(() => {
    shownUserRef.current = sessionUser;
  }, [sessionUser]);

  useEffect(() => {
    let hasLeft = false;
    let nextTry: number | undefined;
    const ask = async () => {
      const {
        user,
        pendingGuestRules: pending,
        failed,
      } = await fetchAuthSession();
      if (hasLeft) return;
      if (failed && isDraftAccountAwaited()) {
        setIsAskingAgain(true);
        nextTry = window.setTimeout(() => void ask(), ASK_AGAIN_MS);
        return;
      }
      openDraftCopy(user?.id ?? null, "create");
      setIsAskingAgain(false);
      setSessionUser(user);
      setPendingGuestRules(user ? (pending ?? []) : []);
    };
    void ask();
    return () => {
      hasLeft = true;
      window.clearTimeout(nextTry);
      leaveDraftCopy();
    };
  }, []);

  // The back button can bring this page back as it was left, and another
  // account can have logged in since.
  useEffect(() => {
    const page = document.documentElement;
    const onHide = (event: PageTransitionEvent) => {
      if (event.persisted) page.style.visibility = "hidden";
    };
    const onShow = async (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      const { user, failed } = await fetchAuthSession();
      const shown = shownUserRef.current;
      const isSame = failed
        ? isLastAccountUnchanged()
        : shown !== undefined && shown?.id === user?.id;
      if (isSame) page.style.visibility = "";
      else window.location.reload();
    };
    window.addEventListener("pagehide", onHide);
    window.addEventListener("pageshow", onShow);
    return () => {
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener("pageshow", onShow);
    };
  }, []);

  return {
    sessionUser,
    pendingGuestRules,
    clearPendingGuestRules: () => setPendingGuestRules([]),
    isAskingAgain,
  };
}

/**
 * Draws nothing. Goes before everything that reads the draft as it appears:
 * effects of an earlier sibling run first.
 */
export function ServerAccount({ id }: { id: string | null | undefined }) {
  useLayoutEffect(() => {
    if (id !== undefined) offerServerAccount(id);
  }, [id]);
  return null;
}
