import type { CreateFlowState } from "../../app/(app)/create/types";
import { keepStoredWordsInEarlierDraft } from "./keepStoredWordsInEarlierDraft";
import {
  readLastPublishedRule,
  type StoredLastPublishedRule,
} from "./lastPublishedRule";
import { openRuleForEdit } from "./openRuleForEdit";

/** `isNotTheirs`: the server answered, and this browser may not change the Rule. */
type NoRule = { ok: false; isNotTheirs: boolean };

/** Was opened on Edit before finished Rules kept their printed words. */
export function isEarlierEditDraft(state: CreateFlowState): boolean {
  return (
    Boolean(state.editingPublishedRuleId?.trim()) &&
    state.cardsKeepingStoredWords === undefined
  );
}

/** A new tab holds the draft but not the Rule, so there the server is asked. */
export async function readRuleBeingEdited(
  id: string,
): Promise<{ ok: true; rule: StoredLastPublishedRule } | NoRule> {
  const last = readLastPublishedRule();
  if (last?.id === id) return { ok: true, rule: last };
  const read = await openRuleForEdit(id);
  return read.outcome === "open"
    ? { ok: true, rule: read.rule }
    : { ok: false, isNotTheirs: read.outcome !== "failed" };
}

/**
 * For a save that cannot wait for the page: the finished Rule's own words, to
 * lay over `draft`. Saving without them would put today's library words under
 * the day people agreed, so a failed read must stop the save.
 *
 * `latest` is asked again after the read. Answers can change while it runs.
 *
 * TODO(legacy): remove with `keepStoredWordsInEarlierDraft`.
 */
export async function readStoredWords(
  latest: () => CreateFlowState,
): Promise<
  { ok: true; draft: CreateFlowState; words: Partial<CreateFlowState> } | NoRule
> {
  for (;;) {
    const asked = latest();
    if (!isEarlierEditDraft(asked))
      return { ok: true, draft: asked, words: {} };
    const read = await readRuleBeingEdited(
      asked.editingPublishedRuleId!.trim(),
    );
    const draft = latest();
    const isSameDraft =
      isEarlierEditDraft(draft) &&
      draft.editingPublishedRuleId === asked.editingPublishedRuleId;
    if (!isSameDraft) continue;
    if (read.ok === false) return read;
    return {
      ok: true,
      draft,
      words: keepStoredWordsInEarlierDraft(draft, read.rule),
    };
  }
}
