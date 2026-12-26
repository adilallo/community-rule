import type { CreateFlowState } from "../../app/(app)/create/types";
import { readPublishedRuleDetail } from "./api";
import { keepStoredWordsInEarlierDraft } from "./keepStoredWordsInEarlierDraft";
import {
  readLastPublishedRule,
  type StoredLastPublishedRule,
} from "./lastPublishedRule";

/** `isNotTheirs`: the server answered, and this browser may not change the Rule. */
type NoRule = { ok: false; isNotTheirs: boolean };

const NOT_THEIR_RULE = new Set([401, 403, 404]);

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
  const read = await readPublishedRuleDetail(id);
  if (read.ok === false) {
    const { status } = read;
    return {
      ok: false,
      isNotTheirs: status !== undefined && NOT_THEIR_RULE.has(status),
    };
  }
  const { rule, viewerIsOwner } = read.detail;
  if (!viewerIsOwner) return { ok: false, isNotTheirs: true };
  if (!rule.document || typeof rule.document !== "object") {
    return { ok: false, isNotTheirs: false };
  }
  return {
    ok: true,
    rule: {
      id: rule.id,
      title: rule.title,
      summary: rule.summary,
      document: rule.document as Record<string, unknown>,
    },
  };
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
