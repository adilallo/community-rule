import {
  publishedRuleEditWouldReplaceDraft,
  publishedRuleWasMadeFrom,
} from "../../../../lib/create/beginEditingPublishedRule";
import { createFlowStateHasAnswers } from "../../../../lib/create/finishedAnswers";
import { readLastPublishedRule } from "../../../../lib/create/lastPublishedRule";
import { readAnonymousCreateFlowStateUntracked } from "./anonymousDraftStorage";
import { CREATE_ROUTES } from "./createFlowPaths";
import { clearCardWordsOf } from "./openCardStorage";
import { readStagedLogo } from "./readStagedLogo";

export type CompletedStepExitRouter = { push: (_href: string) => void };

/**
 * All tabs share one browser draft, so the one found here can be a new Rule
 * from another tab. An edit of the Rule on this page belongs to it and goes.
 * `same` says what is printed is the same: a logo may still be staged beside it.
 */
function whoseDraft(): "nobody" | "shown" | "same" | "another" {
  const draft = readAnonymousCreateFlowStateUntracked();
  if (!createFlowStateHasAnswers(draft)) return "nobody";
  const shown = readLastPublishedRule();
  if (!shown) return "another";
  // An edit of another Rule can read the same as this one, so the id decides.
  const editingId = draft.editingPublishedRuleId?.trim();
  if (editingId) return editingId === shown.id ? "shown" : "another";
  return !publishedRuleEditWouldReplaceDraft(draft, shown) ||
    publishedRuleWasMadeFrom(draft, shown)
    ? "same"
    : "another";
}

async function whoseDraftWithLogo(): Promise<ReturnType<typeof whoseDraft>> {
  if (whoseDraft() !== "same") return whoseDraft();
  // Another tab can write a draft during this wait, so look again after it.
  return (await readStagedLogo()) !== null ? "another" : whoseDraft();
}

/**
 * Leaving `/create/completed` (post-publish shell or managing a rule from profile).
 *
 * Clears wizard client state only, and only when no other Rule's draft is in it.
 * Does **not** `DELETE /api/drafts/me` — the stored draft may be unrelated
 * in-progress work for another rule (one `RuleDraft` row per authenticated user).
 */
export async function runCompletedStepExit(opts: {
  clearState: () => void;
  clearAnonymousCreateFlowStorage: () => void;
  router: CompletedStepExitRouter;
}): Promise<void> {
  const whose = await whoseDraftWithLogo();
  if (whose !== "another") {
    // Words kept on another Rule or draft are not part of what is left here.
    if (whose === "shown") clearCardWordsOf(readLastPublishedRule()?.id);
    if (whose === "same") clearCardWordsOf(undefined);
    opts.clearState();
    opts.clearAnonymousCreateFlowStorage();
  }
  opts.router.push(CREATE_ROUTES.root);
}
