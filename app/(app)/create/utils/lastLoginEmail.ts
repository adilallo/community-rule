/** Same key as `LAST_LOGIN_EMAIL_KEY` in LoginForm; importing it would bundle the form here. */
export const LAST_LOGIN_EMAIL_KEY = "communityrule.last-login-email";

/** Log in starts with this address the next time it opens in this tab. */
export function rememberLoginEmail(email: string): void {
  try {
    window.sessionStorage.setItem(LAST_LOGIN_EMAIL_KEY, email);
  } catch {
    // Storage can be off; Log in then starts empty.
  }
}
