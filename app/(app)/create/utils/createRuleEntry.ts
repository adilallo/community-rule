import { createFlowStateHasAnswers } from "../../../../lib/create/finishedAnswers";
import { readAnonymousCreateFlowState } from "./anonymousDraftStorage";
import { readCoreValueDetailsFromLocalStorage } from "./coreValueDetailsLocalStorage";

export function hasBrowserCreateFlowDraft(): boolean {
  if (createFlowStateHasAnswers(readAnonymousCreateFlowState())) return true;
  return Object.keys(readCoreValueDetailsFromLocalStorage()).length > 0;
}
