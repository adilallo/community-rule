"use client";

import { useEffect, useState } from "react";
import { keepStoredWordsInEarlierDraft } from "../../../../lib/create/keepStoredWordsInEarlierDraft";
import {
  readLastPublishedRule,
  type StoredLastPublishedRule,
} from "../../../../lib/create/lastPublishedRule";
import {
  isEarlierEditDraft,
  readRuleBeingEdited,
} from "../../../../lib/create/readStoredWords";
import type { CreateFlowState } from "../types";

/**
 * On every step, because Save & exit saves the Rule from any of them. A new
 * tab holds the draft but not the Rule, so there it is read from the server.
 *
 * TODO(legacy): remove with `keepStoredWordsInEarlierDraft`.
 */
export function useStoredWordsInEarlierDraft(
  state: CreateFlowState,
  updateState: (_patch: Partial<CreateFlowState>) => void,
  currentStep: string | null | undefined,
): void {
  const [fetched, setFetched] = useState<StoredLastPublishedRule | null>(null);
  const editingId = state.editingPublishedRuleId?.trim() ?? "";
  const isEarlierDraft = isEarlierEditDraft(state);

  // The step is listed so that a failed read is tried again on the next one.
  useEffect(() => {
    if (!isEarlierDraft || readLastPublishedRule()?.id === editingId) return;
    let isCurrent = true;
    void readRuleBeingEdited(editingId).then((read) => {
      if (isCurrent && read.ok) setFetched(read.rule);
    });
    return () => {
      isCurrent = false;
    };
  }, [isEarlierDraft, editingId, currentStep]);

  useEffect(() => {
    if (!isEarlierDraft) return;
    const rule = [readLastPublishedRule(), fetched].find(
      (found) => found?.id === editingId,
    );
    if (rule) updateState(keepStoredWordsInEarlierDraft(state, rule));
  }, [isEarlierDraft, editingId, fetched, state, updateState]);
}
