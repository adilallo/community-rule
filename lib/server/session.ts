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
 * 5. **Invitation sessions.** Invitation emails get forwarded, so a session
 *    started from one (`invite`) opens only the Rules on `inviteRuleIds`.
 *    `getSession` and `getSessionUser` answer null for it, which closes every
 *    route by default. A route that serves the invited Rule itself asks
 *    `getRuleReader`, and `tests/unit/inviteSessionAccess.test.ts` lists
 *    those routes. A copy made in one belongs to the account, so only its
 *    files (`inviteFileIds`) open, for the page that shows the finished copy.
 *    A login in the same browser replaces the session.
 * 6. **Guest claims.** New sessions do not attach guest Rules. The Rules of the
 *    login request and the unowned Rules of this browser wait on the session
 *    until attach or decline.
 */

export const SESSION_COOKIE_NAME = "cr_session";
const SESSION_MAX_AGE_SEC = 60 * 60 * 24 * 30;
const SESSION_GLOBAL_PRUNE_PROB = 0.05;

export type SessionKind = "login" | "invite";

/** Carries `sessionKind` so that no check on the user can lose sight of it. */
export type SessionUser = User & { sessionKind: SessionKind };

export type SessionInfo = {
  user: User;
  tokenHash: string;
  pendingGuestClaimHashes: string[];
};

type StoredSession = SessionInfo & {
  kind: SessionKind;
  inviteRuleIds: string[];
  inviteFileIds: string[];
};

function asSessionKind(value: string): SessionKind {
  return value === "login" ? "login" : "invite";
}

async function sessionTokenHashFromRequest(): Promise<string | null> {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    return hashSessionToken(token, getSessionPepper());
  } catch {
    return null;
  }
}

/** Not exported: a caller could take an invitation session for a login. */
async function readStoredSession(): Promise<StoredSession | null> {
  const tokenHash = await sessionTokenHashFromRequest();
  if (!tokenHash) return null;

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
    inviteRuleIds: session.inviteRuleIds,
    inviteFileIds: session.inviteFileIds,
  };
}

/** The login session. Null for an invitation session. */
export async function getSession(): Promise<SessionInfo | null> {
  const session = await readStoredSession();
  return session?.kind === "login" ? session : null;
}

/** The logged-in person. Null for an invitation session. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await getSession();
  return session ? { ...session.user, sessionKind: "login" } : null;
}

/** For replacing an invitation session or naming its address, not for access. */
export async function getInviteSession(): Promise<{
  user: User;
  ruleIds: string[];
} | null> {
  const session = await readStoredSession();
  return session?.kind === "invite"
    ? { user: session.user, ruleIds: session.inviteRuleIds }
    : null;
}

/**
 * Who is reading this one Rule: the logged-in person, or the invited person
 * when the invitation was for this Rule.
 *
 * When `isInviteSession` and the Rule cannot be read, ask for a login whether
 * or not the Rule exists. "Not found" would tell the two apart.
 */
export async function getRuleReader(
  ruleId: string,
): Promise<{ user: SessionUser | null; isInviteSession: boolean }> {
  const session = await readStoredSession();
  if (!session) return { user: null, isInviteSession: false };
  const isInviteSession = session.kind === "invite";
  const mayRead = !isInviteSession || session.inviteRuleIds.includes(ruleId);
  return {
    user: mayRead ? { ...session.user, sessionKind: session.kind } : null,
    isInviteSession,
  };
}

/**
 * Lets this invitation session show these files. Pass only files it just
 * copied: they open whatever Rule they belong to.
 */
export async function openFilesToInviteSession(
  fileIds: string[],
): Promise<void> {
  if (fileIds.length === 0) return;
  const tokenHash = await sessionTokenHashFromRequest();
  if (!tokenHash) return;
  try {
    await prisma.session.updateMany({
      where: { tokenHash, kind: "invite" },
      data: { inviteFileIds: { push: fileIds } },
    });
  } catch (err) {
    // The copy is saved. Failing here would have the person make a second one.
    logger.warn("[session] could not open a copy's files", err);
  }
}

export async function inviteSessionMayReadFile(
  fileId: string,
): Promise<boolean> {
  const session = await readStoredSession();
  return session?.kind === "invite" && session.inviteFileIds.includes(fileId);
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
    /** Makes an invitation session that opens these Rules and nothing else. */
    inviteRuleIds?: string[];
    pendingGuestClaimHashes?: string[];
  } = {},
): Promise<{ token: string; expiresAt: Date }> {
  const pepper = getSessionPepper();
  const token = newSessionToken();
  const tokenHash = hashSessionToken(token, pepper);
  const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_SEC * 1000);
  const pending = parseClaimHashList(opts.pendingGuestClaimHashes);
  // Read now: once the caller sets the new cookie, this one is gone.
  const replacedTokenHash = await sessionTokenHashFromRequest();

  await prisma.session.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
      kind: opts.inviteRuleIds ? "invite" : "login",
      inviteRuleIds: opts.inviteRuleIds ?? [],
      pendingGuestClaimHashes: pending.length > 0 ? pending : undefined,
    },
  });

  try {
    if (replacedTokenHash) {
      await prisma.session.deleteMany({
        where: { tokenHash: replacedTokenHash, kind: "invite" },
      });
    }
    await pruneExpiredSessions({ userId });
    if (Math.random() < SESSION_GLOBAL_PRUNE_PROB) {
      await pruneExpiredSessions();
    }
  } catch (err) {
    logger.warn("[session] old-row cleanup failed", err);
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
  const tokenHash = await sessionTokenHashFromRequest();
  await clearSessionCookie();
  if (!tokenHash) return;

  await prisma.session.deleteMany({ where: { tokenHash } });
}
