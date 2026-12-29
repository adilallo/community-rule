import { fetchAuthSession } from "../../../../lib/create/api";
import type { CreateFlowState } from "../types";
import {
  hasCardWordsSavedFor,
  takeBackCardWordsSavedFor,
} from "./openCardStorage";

/**
 * Ask right after an answer about the account's draft. An answer names nobody,
 * and in another tab someone else can have logged in since this page opened:
 * their draft says nothing about words that wait for `userId`.
 *
 * @returns also `false` when no words wait, without a request.
 */
export async function mayTouchCardWordsSavedFor(
  userId: string,
): Promise<boolean> {
  if (!hasCardWordsSavedFor(userId)) return false;
  return (await fetchAuthSession()).user?.id === userId;
}

/** Call with the account's draft before a page shows it: an open card reads its words once. */
export function takeBackCardWordsOf(
  draft: CreateFlowState,
  userId: string,
): void {
  // Words are only set aside for a new Rule. An edit came here some other way.
  if (!draft.editingPublishedRuleId) takeBackCardWordsSavedFor(userId);
}
