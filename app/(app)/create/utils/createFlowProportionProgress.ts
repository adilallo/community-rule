import type { ProportionBarState } from "../../../components/progress/ProportionBar/ProportionBar.types";
import type { CreateFlowStep } from "../types";
import { FLOW_STEP_ORDER, getStepIndex } from "./flowSteps";

/**
 * One `ProportionBarState` per index in `FLOW_STEP_ORDER` (same length).
 * Third Create Community step (`community-structure`) uses `1-2` per Figma.
 */
const PROPORTION_BY_STEP_INDEX: readonly ProportionBarState[] = [
  "1-0", // informational
  "1-1", // community-name
  "1-2", // community-structure
  "1-3", // community-context
  "1-4", // community-place
  "1-5", // community-size
  "1-6", // setup-questions
  "1-7", // community-upload
  "1-8", // community-save
  "1-9", // review
  "2-1", // core-values
  "2-2", // communication-methods (Figma — Compact Card Stack)
  "2-3", // membership-methods (Figma — Compact Card Stack `20858:13947`)
  "2-4", // decision-approaches (Figma Flow — Right Rail `20523:23509`)
  "2-5", // conflict-management (Figma Flow — Compact Card Stack `20879:15979`)
  "3-1", // final-review
  "3-2", // confirm-stakeholders
  "3-2", // completed
] as const;

if (PROPORTION_BY_STEP_INDEX.length !== FLOW_STEP_ORDER.length) {
  throw new Error(
    "createFlowProportionProgress: PROPORTION_BY_STEP_INDEX length must match FLOW_STEP_ORDER",
  );
}

export function getProportionBarProgressForCreateFlowStep(
  step: CreateFlowStep | null | undefined,
): ProportionBarState {
  if (step === "edit-rule") {
    return "3-2";
  }
  const idx = getStepIndex(step);
  if (idx < 0) return "1-0";
  return PROPORTION_BY_STEP_INDEX[idx] ?? "1-0";
}
