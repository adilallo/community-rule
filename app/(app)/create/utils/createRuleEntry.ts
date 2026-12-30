import {
  isDraftAccountAwaited,
  whenDraftAccountKnown,
} from "../../../../lib/create/draftAccount";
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

/**
 * For a check on arrival: until the session has answered, an account's own
 * draft reads as none.
 *
 * @returns Call when the page is left, so that `check` no longer runs.
 */
export function onceDraftAccountKnown(check: () => void): () => void {
  let hasLeft = false;
  if (isDraftAccountAwaited()) {
    void whenDraftAccountKnown().then(() => {
      if (!hasLeft) check();
    });
  } else {
    check();
  }
  return () => {
    hasLeft = true;
  };
}
