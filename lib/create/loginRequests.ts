import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  SHOWN_ACCOUNT_HEADER,
  shownAccountHeaders,
} from "../shownAccountHeader";
import {
  DRAFT_SAVE_NETWORK_ERROR,
  jsonHeaders,
  namesOtherAccount,
  parseJson,
  retryAfterFromResponse,
  safeParseJsonResponse,
  shownErrorMessage,
} from "./apiAnswers";
import { draftCopyAccount, rememberLastAccount } from "./draftAccount";
import { dropStaleKeptShare, forgetKeptShare } from "./keptShare";
import { timeLimit } from "./timeLimit";

export type PendingGuestRuleForClient = {
  id: string;
  title: string;
};

export async function fetchAuthSession(): Promise<{
  user: { id: string; email: string } | null;
  pendingGuestRules?: PendingGuestRuleForClient[];
  /** Only an opened invitation in this browser. Never store or log it. */
  invitedEmail?: string;
  /** The session could not be read, so `user: null` does not mean logged out. */
  failed?: true;
}> {
  // Before the request, because the hour ends without an answer too.
  dropStaleKeptShare(null);
  try {
    const res = await fetch("/api/auth/session", {
      credentials: "include",
    });
    if (!res.ok) return { user: null, failed: true };
    const session = await parseJson<{
      user: { id: string; email: string } | null;
      pendingGuestRules?: PendingGuestRuleForClient[];
    }>(res);
    dropStaleKeptShare(session.user?.email ?? null);
    if (session.user) rememberLastAccount(session.user);
    return session;
  } catch {
    // The create flow keeps answers in the browser only once this settles.
    return { user: null, failed: true };
  }
}

type EmailedLinkResult =
  | { ok: true }
  | {
      ok: false;
      error: string;
      /** Missing when the server gave no answer. */
      status?: number;
      retryAfterMs?: number;
      /** The wait is for everybody on this network, not for this address. */
      isNetworkFull?: boolean;
      /** The server sends to no address written like this one. */
      isRefusedAddress?: boolean;
      /** The address belongs to an account, this one or another. */
      isInUse?: boolean;
      /** The account named in the request is not the one logged in. */
      isOtherAccount?: boolean;
    };

function namesField(data: unknown, field: string): boolean {
  const body = data as { details?: { field?: unknown } | null } | null;
  return body?.details?.field === field;
}

function namesNetwork(data: unknown): boolean {
  const body = data as { details?: { limit?: unknown } | null } | null;
  return body?.details?.limit === "network";
}

/** Without a limit, a server that never answers leaves the field locked for good. */
const EMAILED_LINK_TIMEOUT_MS = 20_000;

async function postEmailedLinkRequest(
  path: string,
  body: Record<string, unknown>,
  headers: Record<string, string> = {},
): Promise<EmailedLinkResult> {
  const limit = timeLimit(EMAILED_LINK_TIMEOUT_MS);
  try {
    const res = await fetch(path, {
      method: "POST",
      credentials: "include",
      headers: { ...jsonHeaders, ...headers },
      body: JSON.stringify(body),
      signal: limit.signal,
    });
    if (res.ok) return { ok: true };
    const data = await safeParseJsonResponse(res);
    return {
      ok: false,
      error: shownErrorMessage(res, data),
      status: res.status,
      retryAfterMs: retryAfterFromResponse(res, data),
      isNetworkFull: namesNetwork(data),
      isRefusedAddress: namesField(data, "email"),
      isInUse: namesField(data, "newEmail"),
      isOtherAccount: namesOtherAccount(data),
    };
  } catch {
    return { ok: false, error: DRAFT_SAVE_NETWORK_ERROR };
  } finally {
    limit.clear();
  }
}

export async function requestMagicLink(
  email: string,
  nextPath?: string,
  draft?: CreateFlowState,
): Promise<EmailedLinkResult> {
  const sendsDraft = draft !== undefined && Object.keys(draft).length > 0;
  return postEmailedLinkRequest(
    "/api/auth/magic-link/request",
    {
      email,
      ...(nextPath ? { next: nextPath } : {}),
      ...(sendsDraft ? { draft } : {}),
    },
    sendsDraft ? shownAccountHeaders(draftCopyAccount()) : undefined,
  );
}

/**
 * `userId` is the account the page shows. Without it, whoever is logged in is
 * logged out. With it, what Share kept stays until the caller knows that the
 * login has ended.
 */
export async function logout(
  userId?: string,
): Promise<{ ok: true } | { ok: false; isOtherAccount?: boolean }> {
  if (!userId) forgetKeptShare();
  try {
    const res = await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
      headers: shownAccountHeaders(userId),
    });
    if (res.ok) return { ok: true };
    return {
      ok: false,
      isOtherAccount: namesOtherAccount(await safeParseJsonResponse(res)),
    };
  } catch {
    return { ok: false };
  }
}

/** Emails a confirmation link to `newEmail`. `userId` is the account the page shows. */
export async function requestEmailChange(
  newEmail: string,
  userId: string,
): Promise<EmailedLinkResult> {
  return postEmailedLinkRequest(
    "/api/user/email-change/request",
    { newEmail },
    { [SHOWN_ACCOUNT_HEADER]: userId },
  );
}
