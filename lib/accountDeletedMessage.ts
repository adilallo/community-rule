const ACCOUNT_DELETED_KEY = "communityrule.account-deleted";

/** Delete account ends on Home, which says it once. */
export function leaveAccountDeletedMessage(): void {
  try {
    window.sessionStorage.setItem(ACCOUNT_DELETED_KEY, "1");
  } catch {
    // Storage is off: Home opens without the message.
  }
}

/** Reading takes the message, so a reload of Home does not repeat it. */
export function takeAccountDeletedMessage(): boolean {
  try {
    const left = window.sessionStorage.getItem(ACCOUNT_DELETED_KEY) !== null;
    window.sessionStorage.removeItem(ACCOUNT_DELETED_KEY);
    return left;
  } catch {
    return false;
  }
}
