import type { AsyncConfirmOptions } from "../../../hooks/useAsyncConfirm";
import draftQuestion from "../../../../messages/en/components/draftQuestion.json";
import { saveDraftToServer } from "../../../../lib/create/api";
import { isBackendSyncEnabled } from "../../../../lib/create/backendSyncEnabled";
import { ruleEditHasChanges } from "../../../../lib/create/beginEditingPublishedRule";
import {
  draftCopyNow,
  lastAccountId,
  nextCopy,
  ownCopy,
  PLAIN_COPY,
  withDraftCopy,
} from "../../../../lib/create/draftAccount";
import { createFlowStateHasAnswers } from "../../../../lib/create/finishedAnswers";
import { stateWithPendingCommunityAvatar } from "../../../../lib/create/flushPendingCommunityAvatar";
import { readInviteList } from "../../../../lib/create/inviteList";
import { readLastPublishedRule } from "../../../../lib/create/lastPublishedRule";
import { openRuleForEdit } from "../../../../lib/create/openRuleForEdit";
import type { CreateFlowState } from "../types";
import {
  isStoredAnonymousDraftNewer,
  isStoredDraftUnreadable,
  readAnonymousCreateFlowState,
  readAnonymousCreateFlowStateUntracked,
  writeAnonymousCreateFlowState,
} from "./anonymousDraftStorage";
import { hasCardWordsOf, hasCardWordsSavedFor } from "./openCardStorage";
import { readStagedLogo } from "./readStagedLogo";

/** Opening a finished Rule stores a copy of it here, which holds nothing new. */
async function isUnchangedRule(state: CreateFlowState): Promise<boolean> {
  const id = state.editingPublishedRuleId?.trim();
  if (!id) return false;
  if (
    state.inviteMessage?.trim() ||
    readInviteList(state).waiting.length > 0 ||
    (await readStagedLogo()) !== null
  ) {
    return false;
  }
  const last = readLastPublishedRule();
  if (last?.id === id) return !ruleEditHasChanges(state, last);
  // Without the Rule to compare with, they may hold changes. A deleted Rule's
  // changes can still become a new Rule.
  const answer = await openRuleForEdit(id);
  return answer.outcome === "open" && !ruleEditHasChanges(state, answer.rule);
}

/** The draft this page uses, or `null` when nothing in it could be lost. */
export async function readAnswersHere(
  read = readAnonymousCreateFlowStateUntracked,
): Promise<CreateFlowState | null> {
  const state = read();
  return createFlowStateHasAnswers(state) && !(await isUnchangedRule(state))
    ? state
    : null;
}

/**
 * Call before Rule `id` is deleted, because nobody can tell afterwards.
 *
 * @returns The copy that opening it left here, or `null` if it holds changes.
 */
export async function readUnchangedCopyOf(
  id: string,
): Promise<CreateFlowState | null> {
  const state = readAnonymousCreateFlowStateUntracked();
  return state.editingPublishedRuleId?.trim() === id &&
    !hasCardWordsOf(id) &&
    (await isUnchangedRule(state))
    ? state
    : null;
}

const hasOtherDraft = (userId: string) =>
  [ownCopy(userId), nextCopy(userId), PLAIN_COPY]
    .filter((copy) => copy !== draftCopyNow())
    .some((copy) =>
      withDraftCopy(
        copy,
        () =>
          isStoredDraftUnreadable() ||
          createFlowStateHasAnswers(readAnonymousCreateFlowStateUntracked()),
      ),
    );

/** The account has no place for these. */
const hasCardWords = (userId: string) =>
  hasCardWordsSavedFor(userId) ||
  [
    undefined,
    readAnonymousCreateFlowStateUntracked().editingPublishedRuleId,
  ].some(hasCardWordsOf);

async function saveAnswers(
  state: CreateFlowState,
  userId: string,
): Promise<"saved" | "notSaved" | "otherAccount"> {
  if (!isBackendSyncEnabled()) return "notSaved";
  const prepared = await stateWithPendingCommunityAvatar(state, userId);
  const answers = prepared.ok ? prepared.state : state;
  const result = await saveDraftToServer(answers, userId);
  if (result.ok === false) {
    return result.isOtherAccount ? "otherAccount" : "notSaved";
  }
  // Log out can still fail. Without its revision the next save of this draft
  // would be refused as another one.
  if (result.revision) {
    writeAnonymousCreateFlowState({
      ...answers,
      serverDraftRevision: result.revision,
    });
  }
  return prepared.ok && !prepared.hasNoRoom ? "saved" : "notSaved";
}

/**
 * Call before Log out, which clears this browser. Saves the draft to the
 * account, and asks when something would still be lost.
 *
 * @returns `false` when they keep it and stay logged in.
 */
export async function keepAnswersBeforeLogout(
  userId: string,
  requestConfirm: (_opts: AsyncConfirmOptions) => Promise<boolean>,
): Promise<boolean> {
  const { title, description, keep, proceed } = draftQuestion.logOut;
  for (;;) {
    const last = lastAccountId();
    // Log out leaves the drafts here then, see `clearTabRuleData`.
    if (last !== null && last !== userId) return true;
    const answers = await readAnswersHere(readAnonymousCreateFlowState);
    const saved = answers ? await saveAnswers(answers, userId) : "saved";
    // Log out says so itself, and deletes nothing.
    if (saved === "otherAccount") return true;
    const losesSomething =
      saved === "notSaved" ||
      isStoredDraftUnreadable() ||
      hasOtherDraft(userId) ||
      hasCardWords(userId);
    if (
      losesSomething &&
      !(await requestConfirm({
        title,
        description,
        proceedText: proceed,
        cancelText: keep,
        keepFirst: true,
      }))
    ) {
      return false;
    }
    // A draft changed in another tab meanwhile is not the one saved or asked about.
    if (!isStoredAnonymousDraftNewer()) return true;
  }
}
