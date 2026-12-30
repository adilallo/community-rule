/** Request header with the id of the account the page shows. */
export const SHOWN_ACCOUNT_HEADER = "X-Shown-Account";

/** For a request a guest may send too: without an account it names none. */
export function shownAccountHeaders(
  userId: string | undefined,
): Record<string, string> | undefined {
  return userId ? { [SHOWN_ACCOUNT_HEADER]: userId } : undefined;
}
