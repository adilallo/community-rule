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
  type StoredLastPublishedRule,
} from "../../../../lib/create/lastPublishedRule";
import { openRuleForEdit } from "../../../../lib/create/openRuleForEdit";
import { publishedRuleVersion } from "../../../../lib/create/publishedRuleVersion";
import { useCreateFlow } from "../context/CreateFlowContext";
import type { CreateFlowStep } from "../types";
import {
  CREATE_ROUTES,
  createCompletedPath,
  createFlowStepPath,
} from "../utils/createFlowPaths";
import {
  CREATE_FLOW_COMPLETED_CLOSED_QUERY,
  CREATE_FLOW_COMPLETED_CLOSED_VALUE,
} from "../utils/flowSteps";

/** `ready` is the only one in which the page may save to the Rule. */
export type ReopenedRuleEditStatus =
  | "ready"
  | "loading"
  | "failed"
  | "loggedOut"
  | "closed";

/** Versions come from `publishedRuleVersion`. */
export type RuleSaveCheckInput = {
  ruleId: string;
  /** What the Rule said when the changes were started. Older drafts have none. */
  startedFrom: string | undefined;
  /** What the save would make the Rule say. */
  sending: string;
};

/**
 * Only `maySave` allows an update, and `version` is what the Rule says now.
 * `stopped` is already explained on the page. `loggedOut` is not: a guest's
 * press goes on without the Rule, and anyone else has to log in.
 */
export type RuleSaveCheck =
  | { outcome: "maySave"; version: string }
  | { outcome: "stopped" | "loggedOut" };

export type CheckRuleBeforeSave = (
  _input: RuleSaveCheckInput,
) => Promise<RuleSaveCheck>;

/** `startedFrom` goes stale when the person saves, and the warning with it. */
type NewerRule = { startedFrom: string; version: string };

/**
 * Puts the server's answer over this tab's copy when it says something else.
 *
 * @returns false when the browser has no room for it.
 */
function keepNewestRule(
  kept: StoredLastPublishedRule | null,
  rule: StoredLastPublishedRule,
): boolean {
  if (
    kept &&
    publishedRuleVersion(kept) === publishedRuleVersion(rule) &&
    kept.ownerEmail === rule.ownerEmail
  ) {
    return true;
  }
  try {
    writeLastPublishedRule({ ...kept, ...rule });
    return true;
  } catch {
    return false;
  }
}

/**
 * Asks the server about the finished Rule being edited: when the page opens,
 * and again right before every save. This tab's own copy is never enough to
 * save on, because the Rule can have been changed or deleted since. The changes
 * can be read and edited while the answer is on its way.
 *
 * `checkBeforeSave` works on every step. A save that would replace a version
 * nobody here has been told about is stopped once, with the warning.
 *
 * `closed` changes nothing: the Rule may belong to another account of the same
 * person, who can still log in there and save. Only `startNewRule` lets go of it.
 *
 * @param isEditing The page edits a finished Rule, so it asks when it opens.
 * @param currentStep Elsewhere a message belongs to the step it was pressed on.
 * @param isLeavingRef Set while the edit was saved or cancelled and the next
 * page has not opened yet.
 * @param onLeave Called right before the changes become a new draft.
 * @returns the status, a function that tries again, and one that makes the
 * changes to a closed Rule a draft for a new one and opens its last step. Then
 * the version somebody saved after these changes were started, with a function
 * for a person who has read that, and the check to run before a save.
 *
 * @example
 * const { status, checkBeforeSave } = useReopenedRuleEdit({
 *   isEditing, currentStep, router, isLeavingRef, onLeave,
 * });
 */
export function useReopenedRuleEdit({
  isEditing,
  currentStep,
  router,
  isLeavingRef,
  onLeave,
}: {
  isEditing: boolean;
  currentStep: CreateFlowStep | null;
  router: { replace: (_href: string) => void };
  isLeavingRef: RefObject<boolean>;
  onLeave?: () => void;
}): {
  status: ReopenedRuleEditStatus;
  /** `failed` came from the check before a save, not from opening the Rule. */
  isSaveStopped: boolean;
  retry: () => void;
  startNewRule: () => void;
  newerVersion: string | null;
  acceptNewerRule: () => void;
  checkBeforeSave: CheckRuleBeforeSave;
} {
  const { state, updateState, replaceState, draftRead, draftSource } =
    useCreateFlow();
  const editingId = state.editingPublishedRuleId?.trim() ?? "";
  const [settled, setSettled] = useState<{
    key: string;
    status: ReopenedRuleEditStatus;
    isSaveStopped?: boolean;
  } | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [newerRule, setNewerRule] = useState<NewerRule | null>(null);

  /** A failed load of the account's draft leaves a page that looks unedited. */
  const isUnread = draftSource === "unread" && !editingId;
  const key = isEditing
    ? `${editingId}|${attempt}`
    : `${editingId}|${currentStep}`;

  const status =
    settled?.key === key ? settled.status : isEditing ? "loading" : "ready";
  const isSaveStopped = status === "failed" && settled?.isSaveStopped === true;

  const latest = { state, router, isEditing, key, newerRule, isSaveStopped };
  const latestRef = useRef(latest);
  useLayoutEffect(() => {
    latestRef.current = latest;
  });
  /** Try again after a stopped save that fails too is still about that save. */
  const isRetryOfSaveRef = useRef(false);
  /** The Rule this visit has loaded, so filling the page does not ask twice. */
  const openedRef = useRef<string | null>(null);
  const closedRuleRef = useRef<{ id: string; document?: unknown } | null>(null);
  /** The changes are becoming a new draft, and its page has not opened yet. */
  const isNewDraftRef = useRef(false);

  useEffect(() => {
    if (!isEditing) {
      openedRef.current = null;
      isNewDraftRef.current = false;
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
    const hasRule = editingId !== "" && kept?.id === editingId;
    let isCurrent = true;
    const isAboutSave = isRetryOfSaveRef.current;
    isRetryOfSaveRef.current = false;
    const settle = (status: ReopenedRuleEditStatus) => {
      setSettled({ key, status, isSaveStopped: isAboutSave });
    };
    const noteVersion = (version: string) => {
      if (!editingId) return;
      const startedFrom = latestRef.current.state.editingRuleVersion;
      if (!startedFrom) {
        // An older draft. From here on it is told about changes like the others.
        updateState({ editingRuleVersion: version });
        return;
      }
      setNewerRule(startedFrom === version ? null : { startedFrom, version });
    };
    if (openedRef.current === `${ruleId}|${attempt}`) {
      setSettled((now) => (now?.key === key ? now : { key, status: "ready" }));
      return;
    }
    settle("loading");

    void (async () => {
      const result = await openRuleForEdit(ruleId);
      if (!isCurrent || isLeavingRef.current) return;
      if (result.outcome === "closed") {
        if (!editingId) {
          clearLastPublishedRule();
          latestRef.current.router.replace(
            createCompletedPath({
              [CREATE_FLOW_COMPLETED_CLOSED_QUERY]:
                CREATE_FLOW_COMPLETED_CLOSED_VALUE,
            }),
          );
          return;
        }
        closedRuleRef.current = { id: ruleId, document: result.document };
        settle("closed");
        return;
      }
      if (result.outcome !== "open") {
        settle(result.outcome);
        return;
      }
      const version = publishedRuleVersion(result.rule);
      if (hasRule && kept) {
        const keptVersion = publishedRuleVersion(kept);
        const now = readLastPublishedRule();
        // Saved from here while this was on its way, so it may be out of date.
        if (!now || publishedRuleVersion(now) !== keptVersion) {
          settle("ready");
          return;
        }
      }
      noteVersion(version);
      if (!keepNewestRule(hasRule ? kept : null, result.rule) && !hasRule) {
        // Storage is full or blocked. Without the Rule the page cannot save.
        settle("failed");
        return;
      }
      openedRef.current = `${ruleId}|${attempt}`;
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
    attempt,
    key,
    isLeavingRef,
    updateState,
  ]);

  /** Without `sending` nothing is being saved, only asked again. */
  const ask = useCallback(
    async ({
      ruleId,
      startedFrom,
      sending,
    }: Omit<RuleSaveCheckInput, "sending"> & {
      sending?: string;
    }): Promise<RuleSaveCheck> => {
      const isAboutSave =
        sending !== undefined || latestRef.current.isSaveStopped;
      // The person can be on another step by the time the answer is here.
      const settle = (status: ReopenedRuleEditStatus) =>
        setSettled({
          key: latestRef.current.key,
          status,
          isSaveStopped: isAboutSave,
        });
      // Takes the last message away, so the same one is noticed again.
      if (!latestRef.current.isEditing) settle("loading");
      const result = await openRuleForEdit(ruleId);
      if (result.outcome === "loggedOut") {
        if (sending === undefined) settle("loggedOut");
        else if (!latestRef.current.isEditing) setSettled(null);
        return { outcome: "loggedOut" };
      }
      if (result.outcome !== "open") {
        if (result.outcome === "closed") {
          closedRuleRef.current = { id: ruleId, document: result.document };
        }
        settle(result.outcome);
        return { outcome: "stopped" };
      }
      const version = publishedRuleVersion(result.rule);
      const warned = latestRef.current.newerRule;
      const last = readLastPublishedRule();
      keepNewestRule(last?.id === ruleId ? last : null, result.rule);
      const isKnown =
        !startedFrom ||
        version === startedFrom ||
        // An earlier save whose answer got lost.
        version === sending ||
        (warned?.startedFrom === startedFrom && warned.version === version);
      if (isKnown) {
        if (!latestRef.current.isEditing) setSettled(null);
        return { outcome: "maySave", version };
      }
      setNewerRule({ startedFrom, version });
      settle("ready");
      return { outcome: "stopped" };
    },
    [],
  );
  const checkBeforeSave: CheckRuleBeforeSave = ask;

  const retry = useCallback(() => {
    const { isEditing: isEditPage, state: now } = latestRef.current;
    const ruleId = now.editingPublishedRuleId?.trim();
    if (isEditPage || !ruleId) {
      isRetryOfSaveRef.current = latestRef.current.isSaveStopped;
      setAttempt((n) => n + 1);
      return;
    }
    void ask({ ruleId, startedFrom: now.editingRuleVersion });
  }, [ask]);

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
      onLeave?.();
      replaceState((prev) => draftFromClosedRule(prev, lostFiles));
      page.replace(createFlowStepPath("final-review"));
    })();
  }, [replaceState, isLeavingRef, onLeave]);

  const acceptNewerRule = useCallback(() => {
    if (newerRule) updateState({ editingRuleVersion: newerRule.version });
  }, [newerRule, updateState]);

  return {
    status,
    isSaveStopped,
    retry,
    startNewRule,
    newerVersion:
      settled?.key === key &&
      status === "ready" &&
      state.editingRuleVersion === newerRule?.startedFrom
        ? (newerRule?.version ?? null)
        : null,
    acceptNewerRule,
    checkBeforeSave,
  };
}
