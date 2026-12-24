import { createFlowStateHasProgress } from "../../../../lib/create/draftHydrationUtils";
import type { CreateFlowStep } from "../types";
import {
  readAnonymousCreateFlowState,
  readAnonymousCreateFlowStateUntracked,
} from "./anonymousDraftStorage";
import { CREATE_ROUTES, createFlowStepPath } from "./createFlowPaths";
import { readCoreValueDetailsFromLocalStorage } from "./coreValueDetailsLocalStorage";
import { isValidStep } from "./flowSteps";

const NON_RESUME_STEPS = new Set<CreateFlowStep>(["completed", "edit-rule"]);

/** Only peeks: a tab that has marked the draft as read may write over it. */
export function hasBrowserCreateFlowDraft(): boolean {
  if (createFlowStateHasProgress(readAnonymousCreateFlowStateUntracked())) {
    return true;
  }
  return Object.keys(readCoreValueDetailsFromLocalStorage()).length > 0;
}

/**
 * Path for header / Home / Profile **Create rule**. Never clears the browser
 * draft or `DELETE`s `/api/drafts/me` — resume where the draft was left.
 * Finish of a Rule clears that draft first, so the next Create rule is empty.
 */
export function createRuleEntryPath(): string {
  const local = readAnonymousCreateFlowState();
  const step = local.currentStep;
  if (
    createFlowStateHasProgress(local) &&
    isValidStep(step) &&
    !NON_RESUME_STEPS.has(step)
  ) {
    return createFlowStepPath(step);
  }
  return CREATE_ROUTES.createFirstStep;
}
