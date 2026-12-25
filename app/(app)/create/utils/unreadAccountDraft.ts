/**
 * Holds the id of the person whose saved draft this browser has asked for and
 * not read yet. Until then the page may lack answers the account has, so its
 * copy must neither win over the account's draft nor replace it. Kept in
 * storage, because the words typed meanwhile survive a reload too.
 */
const STORAGE_KEY = "create-flow-account-draft-unread";

/** Stands in where storage is blocked. */
let unreadUserId: string | null = null;

export function markAccountDraftUnread(userId: string): void {
  unreadUserId = userId;
  try {
    window.localStorage.setItem(STORAGE_KEY, userId);
  } catch {
    // Storage blocked: the answers do not outlive this page either.
  }
}

export function clearAccountDraftUnread(): void {
  unreadUserId = null;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked: nothing was written.
  }
}

export function isAccountDraftUnread(userId: string): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === userId;
  } catch {
    return unreadUserId === userId;
  }
}
