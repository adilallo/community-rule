import { INVITE_COPY_QUERY, INVITE_COPY_VALUE } from "./invitePaths";

/** A shorter token was cut off on its way here and cannot open anything. */
export function isWholeLinkToken(token: string): boolean {
  return token.length >= 10;
}

/** `draftGone`: the page asked about a draft that the account no longer has. */
export function magicLinkConfirmPath(
  token: string,
  opts?: { draftGone?: boolean },
): string {
  const params = new URLSearchParams({ token });
  if (opts?.draftGone) params.set("draft", "gone");
  return `/login/confirm?${params.toString()}`;
}

export function magicLinkVerifyPath(token: string): string {
  return `/api/auth/magic-link/verify?token=${encodeURIComponent(token)}`;
}

export function inviteConfirmPath(
  token: string,
  opts?: { copy?: boolean },
): string {
  const params = new URLSearchParams({ token });
  if (opts?.copy) {
    params.set(INVITE_COPY_QUERY, INVITE_COPY_VALUE);
  }
  return `/invite/confirm?${params.toString()}`;
}

export function inviteVerifyPath(
  token: string,
  opts?: { copy?: boolean },
): string {
  const params = new URLSearchParams({ token });
  if (opts?.copy) {
    params.set(INVITE_COPY_QUERY, INVITE_COPY_VALUE);
  }
  return `/api/invites/rule-stakeholder/verify?${params.toString()}`;
}

/** The two people the wrong account page names. Their addresses stay out of its URL. */
export type WrongInviteAccount = {
  invitedEmail: string;
  signedInEmail: string;
};

export function stakeholderWrongAccountLoginPath(opts: {
  token: string;
  copy?: boolean;
}): string {
  const params = new URLSearchParams({
    error: "stakeholder_wrong_account",
    next: inviteConfirmPath(opts.token, { copy: opts.copy }),
  });
  return `/login?${params.toString()}`;
}

export function emailChangeConfirmPath(token: string): string {
  return `/email-change/confirm?token=${encodeURIComponent(token)}`;
}

export type EmailChangeFailure = "invalid" | "expired" | "taken" | "server";

/** A logged-out Profile has no place for this message, so the confirm page says it. */
export function emailChangeFailurePath(
  failure: EmailChangeFailure,
  opts: { isLoggedIn: boolean },
): string {
  const page = opts.isLoggedIn ? "/profile" : "/email-change/confirm";
  return `${page}?error=email_change_${failure}`;
}

export function emailChangeVerifyPath(token: string): string {
  return `/api/user/email-change/verify?token=${encodeURIComponent(token)}`;
}
