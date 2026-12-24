import { cookies } from "next/headers";
import type { User } from "@prisma/client";
import { logger } from "../logger";
import { prisma } from "./db";
import { getSessionPepper } from "./env";
import { parseClaimHashList } from "./guestRuleClaim";
import { hashSessionToken, newSessionToken } from "./hash";

/**
 * Custom session lifecycle (CR-85).
 *
 * Decisions documented here so the implementation below is the canonical
 * source of truth (referenced from `docs/guides/backend-roadmap.md` §4–5).
 *
 * 1. **Policy: multi-device.** A new sign-in (`createSessionForUser`) does
 *    NOT delete the user's other still-valid sessions. Users routinely use
 *    phone + laptop and there is no v1 security argument for forcing a
 *    single active session — pre-publish state lives in `localStorage`
 *    until "Save & Exit", and `/api/auth/logout` only revokes the current
 *    cookie by design.
 * 2. **Rotation: deferred.** No token rotation on privilege-sensitive
 *    actions in v1. Revisit if/when product requires it (ticket calls
 *    this v1.1).
 * 3. **Cleanup: lazy plus a daily job.** Every sign-in prunes the
 *    signing user's own expired rows (cheap — uses `@@index([userId])`).
 *    A small fraction of sign-ins (`SESSION_GLOBAL_PRUNE_PROB`) also runs
 *    a global sweep so rows from users who never return are still bounded
 *    over months. Cloudron also runs `scripts/prune-sessions.ts` daily
 *    (expired sessions, unused links, and old workshop inquiries).
 *    Cleanup on sign-in is best-effort: a prune failure never fails the
 *    sign-in itself.
 * 4. **Email change (CR-103).** After a verified email update, revoke every
 *    `Session` for that `userId` **except** the current browser's session when
 *    the verify link is opened with a valid `cr_session` cookie for the same
 *    user. If there is no such session (e.g. user opened the link on another
 *    device), all sessions are removed and the verify handler issues a new
 *    session cookie so that device is signed in. Other devices must sign in
 *    again.
 * 5. **Invitation sessions.** A session started from a stakeholder invitation
 *    is `invite`. Print, PDF, and Make a copy still work. Changing email or
 *    deleting the account needs a login link to the current address, and so
 *    do named-admin rights (`isRuleAdmin`).
 * 6. **Guest claims.** New sessions do not attach guest Rules. Claims travel
 *    with the login request and wait on the session until attach or decline.
 */

export const SESSION_COOKIE_NAME = "cr_session";
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 30;
const SESSION_GLOBAL_PRUNE_PROB = 0.05;

export type SessionKind = "login" | "invite";

/** Carries `sessionKind` so that no check on the user can lose sight of it. */
export type SessionUser = User & { sessionKind: SessionKind };

export type SessionInfo = {
  user: User;
  kind: SessionKind;
  tokenHash: string;
  pendingGuestClaimHashes: string[];
};

function asSessionKind(value: string | null | undefined): SessionKind {
  return value === "invite" ? "invite" : "login";
}

export async function getSession(): Promise<SessionInfo | null> {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  let pepper: string;
  try {
    pepper = getSessionPepper();
  } catch {
    return null;
  }

  const tokenHash = hashSessionToken(token, pepper);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!session || session.expiresAt < new Date()) {
    return null;
  }

  return {
    user: session.user,
    kind: asSessionKind(session.kind),
    tokenHash: session.tokenHash,
    pendingGuestClaimHashes: parseClaimHashList(session.pendingGuestClaimHashes),
  };
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await getSession();
  return session ? { ...session.user, sessionKind: session.kind } : null;
}

/**
 * When completing email change (CR-103), returns the current request's session
 * `tokenHash` if the cookie maps to a non-expired session for `userId`;
 * otherwise `null` (caller will drop all sessions and create a new one).
 */
export async function getValidatedSessionTokenHashForUser(
  userId: string,
): Promise<string | null> {
  const session = await getSession();
  if (!session || session.user.id !== userId) return null;
  return session.tokenHash;
}

export async function setPendingGuestClaimHashes(
  tokenHash: string,
  hashes: string[],
): Promise<void> {
  await prisma.session.update({
    where: { tokenHash },
    data: { pendingGuestClaimHashes: hashes.length > 0 ? hashes : null },
  });
}

/**
 * Delete expired `Session` rows. Scoped to a single user when `userId` is
 * provided (uses the `@@index([userId])` lookup); otherwise sweeps the
 * whole table. Returns the number of rows deleted.
 */
export async function pruneExpiredSessions(
  opts: { userId?: string } = {},
): Promise<number> {
  const where: { expiresAt: { lt: Date }; userId?: string } = {
    expiresAt: { lt: new Date() },
  };
  if (opts.userId) {
    where.userId = opts.userId;
  }
  const { count } = await prisma.session.deleteMany({ where });
  return count;
}

export async function createSessionForUser(
  userId: string,
  opts: {
    kind?: SessionKind;
    pendingGuestClaimHashes?: string[];
  } = {},
): Promise<{ token: string; expiresAt: Date }> {
  const pepper = getSessionPepper();
  const token = newSessionToken();
  const tokenHash = hashSessionToken(token, pepper);
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SEC * 1000);
  const pending = parseClaimHashList(opts.pendingGuestClaimHashes);

  await prisma.session.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
      kind: opts.kind === "invite" ? "invite" : "login",
      pendingGuestClaimHashes: pending.length > 0 ? pending : undefined,
    },
  });

  try {
    await pruneExpiredSessions({ userId });
    if (Math.random() < SESSION_GLOBAL_PRUNE_PROB) {
      await pruneExpiredSessions();
    }
  } catch (err) {
    logger.warn("[session] expired-row cleanup failed", err);
  }

  return { token, expiresAt };
}

export async function setSessionCookie(
  token: string,
  expiresAt: Date,
): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function destroySessionFromRequest(): Promise<void> {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  await clearSessionCookie();
  if (!token) return;

  let pepper: string;
  try {
    pepper = getSessionPepper();
  } catch {
    return;
  }

  const tokenHash = hashSessionToken(token, pepper);
  await prisma.session.deleteMany({ where: { tokenHash } });
}
