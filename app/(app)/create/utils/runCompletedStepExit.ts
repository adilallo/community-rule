import { publishedRuleEditWouldReplaceDraft } from "../../../../lib/create/beginEditingPublishedRule";
import { createFlowStateHasAnswers } from "../../../../lib/create/finishedAnswers";
import { readLastPublishedRule } from "../../../../lib/create/lastPublishedRule";
import { readAnonymousCreateFlowStateUntracked } from "./anonymousDraftStorage";
import { CREATE_ROUTES } from "./createFlowPaths";

export type CompletedStepExitRouter = { push: (_href: string) => void };

/**
 * All tabs share one browser draft, so the one found here can be a new Rule
 * from another tab. An edit of the Rule on this page belongs to it and goes.
 */
function browserHoldsAnotherDraft(): boolean {
  const draft = readAnonymousCreateFlowStateUntracked();
  const shown = readLastPublishedRule();
  if (!shown) return createFlowStateHasAnswers(draft);
  if (draft.editingPublishedRuleId?.trim() === shown.id) return false;
  return publishedRuleEditWouldReplaceDraft(draft, shown);
}

/**
 * Leaving `/create/completed` (post-publish shell or managing a rule from profile).
 *
 * Clears wizard client state only, and only when no other Rule's draft is in it.
 * Does **not** `DELETE /api/drafts/me` — the stored draft may be unrelated
 * in-progress work for another rule (one `RuleDraft` row per authenticated user).
 */
export function runCompletedStepExit(opts: {
  clearState: () => void;
  clearAnonymousCreateFlowStorage: () => void;
  router: CompletedStepExitRouter;
}): void {
  if (!browserHoldsAnotherDraft()) {
    opts.clearState();
    opts.clearAnonymousCreateFlowStorage();
  }
  opts.router.push(CREATE_ROUTES.root);
}
