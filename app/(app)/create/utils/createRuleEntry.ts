import { createFlowStateHasAnswers } from "../../../../lib/create/finishedAnswers";
import type { CreateFlowStep } from "../types";
import { readAnonymousCreateFlowState } from "./anonymousDraftStorage";
import { CREATE_ROUTES, createFlowStepPath } from "./createFlowPaths";
import { readCoreValueDetailsFromLocalStorage } from "./coreValueDetailsLocalStorage";
import { isValidStep } from "./flowSteps";

const NON_RESUME_STEPS = new Set<CreateFlowStep>(["completed", "edit-rule"]);

export function hasBrowserCreateFlowDraft(): boolean {
  if (createFlowStateHasAnswers(readAnonymousCreateFlowState())) return true;
  return Object.keys(readCoreValueDetailsFromLocalStorage()).length > 0;
}

/**
 * Where **Create rule** opens: the step a draft in this browser was left on,
 * or the first step. `useCreateRuleLink` asks before it, so a draft is still
 * here only when somebody chose to go on with it.
 */
export function createRuleEntryPath(): string {
  const local = readAnonymousCreateFlowState();
  const step = local.currentStep;
  if (
    createFlowStateHasAnswers(local) &&
    isValidStep(step) &&
    !NON_RESUME_STEPS.has(step)
  ) {
    return createFlowStepPath(step);
  }
  return CREATE_ROUTES.createFirstStep;
}
