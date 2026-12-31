import { draftStorage } from "../../../../lib/create/draftAccount";

/**
 * Holds the id of the person whose saved draft this browser has asked for and
 * not read yet. Until then the page may lack answers the account has, so its
 * copy must neither win over the account's draft nor replace it. Kept in
 * storage, because the words typed meanwhile survive a reload too.
 */
export const ACCOUNT_DRAFT_UNREAD_KEY = "create-flow-account-draft-unread";

/** Stands in where storage is blocked. */
let unreadUserId: string | null = null;

export function markAccountDraftUnread(userId: string): void {
  unreadUserId = userId;
  try {
    draftStorage.setItem(ACCOUNT_DRAFT_UNREAD_KEY, userId);
  } catch {
    // Storage blocked: the answers do not outlive this page either.
  }
}

export function clearAccountDraftUnread(): void {
  unreadUserId = null;
  try {
    draftStorage.removeItem(ACCOUNT_DRAFT_UNREAD_KEY);
  } catch {
    // Storage blocked: nothing was written.
  }
}

/** The same for whichever account it is, where nobody has said who is logged in. */
export function isAnyAccountDraftUnread(): boolean {
  try {
    return draftStorage.getItem(ACCOUNT_DRAFT_UNREAD_KEY) !== null;
  } catch {
    return unreadUserId !== null;
  }
}

export function isAccountDraftUnread(userId: string): boolean {
  try {
    return draftStorage.getItem(ACCOUNT_DRAFT_UNREAD_KEY) === userId;
  } catch {
    return unreadUserId === userId;
  }
}
