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
import { publishedRuleVersion } from "../../../../lib/create/publishedRuleVersion";
import { useCreateFlow } from "../context/CreateFlowContext";
import { CREATE_ROUTES, createFlowStepPath } from "../utils/createFlowPaths";

/** `ready` is the only one in which the page may save to the Rule. */
export type ReopenedRuleEditStatus =
  | "ready"
  | "loading"
  | "failed"
  | "loggedOut"
  | "closed";

/**
 * Makes sure the finished Rule being edited is in this browser before the page
 * shows it or saves to it. A new tab after a login has only the changes; the
 * Rule itself is kept per tab. A tab whose changes another one saved has only
 * its old copy of the Rule, which must not go back over the newer one.
 *
 * `closed` changes nothing: the Rule may belong to another account of the same
 * person, who can still log in there and save. Only `startNewRule` lets go of it.
 *
 * @param isEditing The page edits a finished Rule.
 * @param isLeavingRef Set while the edit was saved or cancelled and the next
 * page has not opened yet.
 * @returns the status, a function that tries again, and one that makes the
 * changes to a closed Rule a draft for a new one and opens its last step. And
 * whether somebody saved the Rule after these changes were started, with a
 * function for a person who has read that.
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
  startNewRule: () => void;
  isRuleNewer: boolean;
  acceptNewerRule: () => void;
} {
  const { state, updateState, replaceState, draftRead, draftSource } =
    useCreateFlow();
  const editingId = state.editingPublishedRuleId?.trim() ?? "";
  const [settled, setSettled] = useState<{
    key: string;
    status: ReopenedRuleEditStatus;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  /** `startedFrom` goes stale when the person saves, and the warning with it. */
  const [newerRule, setNewerRule] = useState<{
    startedFrom: string;
    version: string;
  } | null>(null);

  const latestRef = useRef({ state, router });
  useLayoutEffect(() => {
    latestRef.current = { state, router };
  });
  /** The Rule this visit has loaded, so filling the page does not ask twice. */
  const openedRef = useRef<string | null>(null);
  const closedRuleRef = useRef<{ id: string; document?: unknown } | null>(null);
  /** The changes are becoming a new draft, and its page has not opened yet. */
  const isNewDraftRef = useRef(false);

  /** A failed load of the account's draft leaves a page that looks unedited. */
  const isUnread = draftSource === "unread" && !editingId;
  const key = `${editingId}|${attempt}`;

  useEffect(() => {
    if (!isEditing) {
      openedRef.current = null;
      isNewDraftRef.current = false;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- the next edit is another one
      setSettled(null);
      setNewerRule(null);
      return;
    }
    if (!draftRead || isUnread) return;
    if (isLeavingRef.current || isNewDraftRef.current) return;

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
    const noteVersion = (version: string) => {
      const startedFrom = latestRef.current.state.editingRuleVersion;
      setNewerRule(
        editingId && startedFrom && startedFrom !== version
          ? { startedFrom, version }
          : null,
      );
    };
    settle(hasRule ? "ready" : "loading");
    if (hasRule && openedRef.current === ruleId) return;

    void (async () => {
      const result = await openRuleForEdit(ruleId);
      if (!isCurrent || isLeavingRef.current) return;
      if (result.outcome === "closed") {
        if (!editingId) {
          clearLastPublishedRule();
          latestRef.current.router.replace(CREATE_ROUTES.completed);
          return;
        }
        closedRuleRef.current = { id: ruleId, document: result.document };
        settle("closed");
        return;
      }
      if (result.outcome !== "open") {
        if (!hasRule) settle(result.outcome);
        return;
      }
      const version = publishedRuleVersion(result.rule);
      if (hasRule && kept) {
        const keptVersion = publishedRuleVersion(kept);
        const now = readLastPublishedRule();
        // Saved from here while this was on its way, so it may be out of date.
        if (!now || publishedRuleVersion(now) !== keptVersion) return;
        noteVersion(version);
        if (version === keptVersion) return;
      } else {
        noteVersion(version);
      }
      try {
        writeLastPublishedRule({ ...(hasRule ? kept : {}), ...result.rule });
      } catch {
        if (hasRule) return;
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
  }, [isEditing, draftRead, isUnread, editingId, key, isLeavingRef]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  const startNewRule = useCallback(() => {
    const closed = closedRuleRef.current;
    if (!closed || isNewDraftRef.current) return;
    isNewDraftRef.current = true;
    void (async () => {
      const lostFiles = await findLostFiles(
        latestRef.current.state,
        closed.document,
      );
      const { state: now, router: page } = latestRef.current;
      // Cancelled, or another tab put a different draft here meanwhile.
      if (
        isLeavingRef.current ||
        now.editingPublishedRuleId?.trim() !== closed.id
      ) {
        isNewDraftRef.current = false;
        return;
      }
      if (readLastPublishedRule()?.id === closed.id) clearLastPublishedRule();
      replaceState((prev) => draftFromClosedRule(prev, lostFiles));
      page.replace(createFlowStepPath("final-review"));
    })();
  }, [replaceState, isLeavingRef]);

  const acceptNewerRule = useCallback(() => {
    if (newerRule) updateState({ editingRuleVersion: newerRule.version });
  }, [newerRule, updateState]);

  const status = !isEditing
    ? "ready"
    : settled?.key === key
      ? settled.status
      : "loading";
  return {
    status,
    retry,
    startNewRule,
    isRuleNewer:
      isEditing &&
      status === "ready" &&
      newerRule !== null &&
      state.editingRuleVersion === newerRule.startedFrom,
    acceptNewerRule,
  };
}
