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
const ANSWER_WITHIN_MS = 3_000;

type SessionUser = { id: string; email: string };
type SessionAnswer = Awaited<ReturnType<typeof fetchAuthSession>>;

const noAnswerInTime = () =>
  new Promise<SessionAnswer>((resolve) => {
    window.setTimeout(
      () => resolve({ user: null, failed: true }),
      ANSWER_WITHIN_MS,
    );
  });

/**
 * Who is logged in on Create, and with it which draft of this browser the page
 * uses. While a draft of an account may be stored here and the session cannot
 * be read, nobody knows whose page this is, so it asks again.
 *
 * @returns The user, `undefined` until known, the Rules that wait for a claim,
 *   and whether an account's draft waits because the answer takes long.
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
    const slowAnswer = window.setTimeout(() => {
      if (isDraftAccountAwaited()) setIsAskingAgain(true);
    }, ANSWER_WITHIN_MS);
    return () => {
      hasLeft = true;
      window.clearTimeout(slowAnswer);
      window.clearTimeout(nextTry);
      leaveDraftCopy();
    };
  }, []);

  // The back button can bring this page back as it was left, and another
  // account can have logged in since.
  useEffect(() => {
    let hasLeft = false;
    const page = document.documentElement;
    const isSameAccount = ({ user, failed }: SessionAnswer) => {
      const shown = shownUserRef.current;
      return failed
        ? isLastAccountUnchanged()
        : shown !== undefined && shown?.id === user?.id;
    };
    const showOrReload = (isSame: boolean) => {
      page.style.visibility = isSame ? "" : "hidden";
      if (!isSame) window.location.reload();
    };
    const onHide = (event: PageTransitionEvent) => {
      if (event.persisted) page.style.visibility = "hidden";
    };
    const onShow = async (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      const asked = fetchAuthSession();
      // The page is hidden until then, and a request can hang for minutes.
      const inTime = await Promise.race([asked, noAnswerInTime()]);
      const isSame = isSameAccount(inTime);
      showOrReload(isSame);
      if (!isSame) return;
      const answer = await asked;
      if (answer === inTime || answer.failed || hasLeft) return;
      if (!isSameAccount(answer)) showOrReload(false);
    };
    window.addEventListener("pagehide", onHide);
    window.addEventListener("pageshow", onShow);
    return () => {
      hasLeft = true;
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
