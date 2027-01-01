import {
  DRAFT_KEY,
  draftCopyNow,
  draftStorage,
  hasDraftIn,
  moveSessionItems,
  nextCopy,
  ownCopy,
  pinDraftCopy,
  PLAIN_COPY,
  withDraftCopy,
  type DraftCopy,
} from "../../../../lib/create/draftAccount";
import { createFlowStateHasProgress } from "../../../../lib/create/draftHydrationUtils";
import {
  answersVersion,
  withoutAddress,
} from "../../../../lib/create/finishedAnswers";
import {
  forgetLogoDraft,
  LOGO_DRAFT_KEY,
  startNextLogoDraft,
} from "../../../../lib/create/logoDraft";
import type { CreateFlowState } from "../types";
import {
  CREATE_FLOW_ANONYMOUS_REV_KEY,
  CREATE_FLOW_INVITES_PENDING_KEY,
  CREATE_FLOW_TRANSFER_PENDING_KEY,
  readAnonymousCreateFlowStateUntracked,
} from "./anonymousDraftStorage";
import { clearCreateFlowPersistedDrafts } from "./clearCreateFlowPersistedDrafts";
import { CORE_VALUE_DETAILS_STORAGE_KEY } from "./coreValueDetailsLocalStorage";
import {
  forgetJoinedCardWords,
  joinCardWords,
  saveCardWordsFor,
} from "./openCardStorage";
import { ACCOUNT_DRAFT_UNREAD_KEY } from "./unreadAccountDraft";

/** Everything but the draft and the count of its writes. */
const PARTS = [
  CREATE_FLOW_TRANSFER_PENDING_KEY,
  CREATE_FLOW_INVITES_PENDING_KEY,
  ACCOUNT_DRAFT_UNREAD_KEY,
  CORE_VALUE_DETAILS_STORAGE_KEY,
] as const;

const read = (name: string, copy: DraftCopy) =>
  withDraftCopy(copy, () => draftStorage.getItem(name));
const write = (name: string, copy: DraftCopy, value: string) =>
  withDraftCopy(copy, () => draftStorage.setItem(name, value));
const remove = (name: string, copy: DraftCopy) =>
  withDraftCopy(copy, () => draftStorage.removeItem(name));

function clearNames(copy: DraftCopy): void {
  PARTS.forEach((name) => remove(name, copy));
  // In this order, see `isStoredDraftTakenAway`.
  remove(DRAFT_KEY, copy);
  remove(CREATE_FLOW_ANONYMOUS_REV_KEY, copy);
}

const isSameWrite = (one: DraftCopy, other: DraftCopy) =>
  [DRAFT_KEY, CREATE_FLOW_ANONYMOUS_REV_KEY].every(
    (name) => read(name, one) === read(name, other),
  );

/** Returns whether all but the open card is in `to`. The source still has it too. */
function copyDraft(from: DraftCopy, to: DraftCopy, account: string): boolean {
  const draft = read(DRAFT_KEY, from);
  const parts = [CREATE_FLOW_ANONYMOUS_REV_KEY, ...PARTS].map(
    (name) => [name, read(name, from)] as const,
  );
  // Without a number of its own its logo is stored for "", see `isOfDraft`.
  const logo = read(LOGO_DRAFT_KEY, from) ?? "0";
  // Asked only now: another tab that moves it too takes parts out of the
  // source once the target has the draft.
  if (isSameWrite(from, to)) return joinCardWords(from, to, account) !== null;
  if (draft === null) return false;

  clearNames(to);
  const undoWords = joinCardWords(from, to, account);
  if (!undoWords) return false;
  try {
    for (const [name, value] of parts) {
      if (value !== null) write(name, to, value);
    }
    write(LOGO_DRAFT_KEY, to, logo);
    // Last: a copy counts once its draft is there.
    write(DRAFT_KEY, to, draft);
    return true;
  } catch {
    clearNames(to);
    undoWords();
    return false;
  }
}

/**
 * New entries come first and old ones go last, so a tab closed in between
 * leaves a whole draft, and the next visit ends the move.
 */
function moveDraft(from: DraftCopy, to: DraftCopy, account: string): void {
  if (!copyDraft(from, to, account)) return;
  forgetJoinedCardWords(from, account);
  moveSessionItems(from, to);
  if (from === PLAIN_COPY) withDraftCopy(from, startNextLogoDraft);
  else forgetLogoDraft(from);
  clearNames(from);
}

/** Words and value details from a visit that left no draft. */
function moveLooseWords(account: string): void {
  const own = ownCopy(account);
  if (joinCardWords(PLAIN_COPY, own, account)) {
    forgetJoinedCardWords(PLAIN_COPY, account);
  }
  moveSessionItems(PLAIN_COPY, own, { onlyIfFree: true });
  const details = read(CORE_VALUE_DETAILS_STORAGE_KEY, PLAIN_COPY);
  if (
    details !== null &&
    !hasDraftIn(own) &&
    read(CORE_VALUE_DETAILS_STORAGE_KEY, own) === null
  ) {
    write(CORE_VALUE_DETAILS_STORAGE_KEY, own, details);
    remove(CORE_VALUE_DETAILS_STORAGE_KEY, PLAIN_COPY);
  }
}

/** A draft made with nobody logged in goes on in the account that logs in. */
function bringForward(account: string): void {
  const own = ownCopy(account);
  const next = nextCopy(account);
  const move = (from: DraftCopy, copies: DraftCopy[]) => {
    if (!hasDraftIn(from)) return;
    const to =
      copies.find((copy) => isSameWrite(from, copy)) ??
      copies.find((copy) => !hasDraftIn(copy));
    // With both places taken it stays where it is and waits.
    if (to !== undefined) moveDraft(from, to, account);
  };
  move(next, [own]);
  move(PLAIN_COPY, [own, next]);
  if (!hasDraftIn(PLAIN_COPY) && !hasDraftIn(next)) moveLooseWords(account);
}

/**
 * Call once the session has answered, before the page reads the draft. From
 * then on this tab uses the draft of `account`, or with nobody logged in the
 * one it showed so far.
 */
export function openDraftCopy(
  account: string | null,
  place: "create" | "profile",
): void {
  if (account !== null) {
    try {
      bringForward(account);
    } catch {
      // Storage blocked: there is no draft to move.
    }
  }
  pinDraftCopy(account, place);
  if (account === null) return;
  try {
    const own = ownCopy(account);
    if (read(LOGO_DRAFT_KEY, own) === null) {
      withDraftCopy(own, startNextLogoDraft);
    }
  } catch {
    // Storage blocked: this page has the only draft.
  }
}

/** True when `saved`, the draft on the account, has all of `draft`. */
export function isSavedAs(draft: CreateFlowState, saved: CreateFlowState): boolean {
  let compared = saved;
  if (draft.communityAvatarFileName && !draft.communityAvatarUrl) {
    // The browser may have the only copy of a logo that was never sent.
    if (!saved.communityAvatarUrl) return false;
    compared = { ...saved, communityAvatarUrl: undefined };
  }
  return (
    answersVersion(withoutAddress(draft)) ===
    answersVersion(withoutAddress(compared))
  );
}

/**
 * Call with the draft the server has for `account`. A login link can bring a
 * draft into the account that also waits here. It must not come up again later.
 */
export function dropSavedGuestDraft(
  account: string,
  saved: CreateFlowState | null | undefined,
): void {
  if (!saved || !createFlowStateHasProgress(saved)) return;
  for (const copy of [nextCopy(account), PLAIN_COPY]) {
    if (copy === draftCopyNow()) continue;
    const draft = withDraftCopy(copy, readAnonymousCreateFlowStateUntracked);
    if (!createFlowStateHasProgress(draft) || !isSavedAs(draft, saved)) {
      continue;
    }
    withDraftCopy(copy, () => {
      saveCardWordsFor(account);
      clearCreateFlowPersistedDrafts();
    });
    if (joinCardWords(copy, ownCopy(account), account)) {
      forgetJoinedCardWords(copy, account);
    }
    if (copy !== PLAIN_COPY) forgetLogoDraft(copy);
  }
}
