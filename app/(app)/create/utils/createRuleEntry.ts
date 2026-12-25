import { createFlowStateHasAnswers } from "../../../../lib/create/finishedAnswers";
import { readAnonymousCreateFlowStateUntracked } from "./anonymousDraftStorage";
import { readCoreValueDetailsFromLocalStorage } from "./coreValueDetailsLocalStorage";

/** Only peeks: a tab that has marked the draft as read may write over it. */
export function hasBrowserCreateFlowDraft(): boolean {
  if (createFlowStateHasAnswers(readAnonymousCreateFlowStateUntracked())) {
    return true;
  }
  return Object.keys(readCoreValueDetailsFromLocalStorage()).length > 0;
}
