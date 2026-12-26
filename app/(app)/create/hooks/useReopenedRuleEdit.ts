"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import {
  draftFromClosedRule,
  findLostFiles,
} from "../../../../lib/create/draftFromClosedRule";
import {
  clearLastPublishedRule,
  readLastPublishedRule,
  writeLastPublishedRule,
} from "../../../../lib/create/lastPublishedRule";
import { openRuleForEdit } from "../../../../lib/create/openRuleForEdit";
import { useCreateFlow } from "../context/CreateFlowContext";
import { CREATE_ROUTES, createFlowStepPath } from "../utils/createFlowPaths";

/** `ready` is the only one in which the page may save to the Rule. */
export type ReopenedRuleEditStatus =
  | "ready"
  | "loading"
  | "failed"
  | "loggedOut";

/**
 * Makes sure the finished Rule being edited is in this browser before the page
 * shows it or saves to it. A new tab after a login has only the changes; the
 * Rule itself is kept per tab. A tab whose changes another one saved has only
 * its old copy of the Rule, which must not go back over the newer one.
 *
 * @param isEditing The page edits a finished Rule.
 * @param isLeavingRef Set while the edit was saved or cancelled and the next
 * page has not opened yet.
 * @returns the status, a function that tries again, and whether the changes
 * were just made into a draft for a new Rule.
 *
 * @example
 * const { status, retry } = useReopenedRuleEdit({ isEditing, router, isLeavingRef });
 */
export function useReopenedRuleEdit({
  isEditing,
  router,
  isLeavingRef,
}: {
  isEditing: boolean;
  router: { replace: (_href: string) => void };
  isLeavingRef: RefObject<boolean>;
}): {
  status: ReopenedRuleEditStatus;
  retry: () => void;
  becameNewDraft: boolean;
  closeNewDraftNotice: () => void;
} {
  const { state, replaceState, draftRead, draftSource } = useCreateFlow();
  const editingId = state.editingPublishedRuleId?.trim() ?? "";
  const [settled, setSettled] = useState<{
    key: string;
    status: ReopenedRuleEditStatus;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [becameNewDraft, setBecameNewDraft] = useState(false);

  const latestRef = useRef({ state, router });
  useLayoutEffect(() => {
    latestRef.current = { state, router };
  });
  /** The Rule this visit has loaded, so filling the page does not ask twice. */
  const openedRef = useRef<string | null>(null);
  /** The changes are a new draft, and its page has not opened yet. */
  const closedRef = useRef(false);

  /** A failed load of the account's draft leaves a page that looks unedited. */
  const isUnread = draftSource === "unread" && !editingId;
  const key = `${editingId}|${attempt}`;

  useEffect(() => {
    if (!isEditing) {
      openedRef.current = null;
      closedRef.current = false;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the next edit is another one
      setSettled(null);
      return;
    }
    if (!draftRead || isUnread) return;
    if (isLeavingRef.current || closedRef.current) return;

    const kept = readLastPublishedRule();
    const ruleId = editingId || kept?.id;
    if (!ruleId) {
      latestRef.current.router.replace(CREATE_ROUTES.completed);
      return;
    }
    // This tab wrote both, so the page can be used while the server answers.
    const hasRule = editingId !== "" && kept?.id === editingId;
    let isCurrent = true;
    const settle = (status: ReopenedRuleEditStatus) => {
      setSettled({ key, status });
    };
    settle(hasRule ? "ready" : "loading");
    if (hasRule && openedRef.current === ruleId) return;

    void (async () => {
      const result = await openRuleForEdit(ruleId);
      const isOver = () => !isCurrent || isLeavingRef.current;
      if (isOver()) return;
      if (result.outcome === "closed") {
        const lostFiles = editingId
          ? await findLostFiles(latestRef.current.state)
          : new Set<string>();
        if (isOver()) return;
        if (kept?.id === ruleId) clearLastPublishedRule();
        if (!editingId) {
          latestRef.current.router.replace(CREATE_ROUTES.completed);
          return;
        }
        closedRef.current = true;
        replaceState((prev) => draftFromClosedRule(prev, lostFiles));
        setBecameNewDraft(true);
        latestRef.current.router.replace(createFlowStepPath("final-review"));
        return;
      }
      if (hasRule) return;
      if (result.outcome !== "open") {
        settle(result.outcome);
        return;
      }
      try {
        writeLastPublishedRule(result.rule);
      } catch {
        // Storage is full or blocked. Without the Rule the page cannot save.
        settle("failed");
        return;
      }
      openedRef.current = ruleId;
      settle("ready");
    })();

    return () => {
      isCurrent = false;
    };
  }, [
    isEditing,
    draftRead,
    isUnread,
    editingId,
    key,
    replaceState,
    isLeavingRef,
  ]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  const closeNewDraftNotice = useCallback(() => setBecameNewDraft(false), []);

  return {
    status: !isEditing
      ? "ready"
      : settled?.key === key
        ? settled.status
        : "loading",
    retry,
    becameNewDraft,
    closeNewDraftNotice,
  };
}
