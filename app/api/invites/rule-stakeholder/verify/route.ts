import { NextRequest } from "next/server";
import { prisma } from "../../../../../lib/server/db";
import {
  getSessionPepper,
  isDatabaseConfigured,
} from "../../../../../lib/server/env";
import { hashSessionToken } from "../../../../../lib/server/hash";
import { copyAddress } from "../../../../../lib/server/invitedReaders";
import {
  REQUEST_ID_HEADER,
  getOrCreateRequestId,
  logRouteError,
  withRequestId,
} from "../../../../../lib/server/requestId";
import { dbUnavailable } from "../../../../../lib/server/responses";
import {
  createSessionForUser,
  getInviteSession,
  getSession,
  setSessionCookie,
} from "../../../../../lib/server/session";
import { refuseCrossSiteWrite } from "../../../../../lib/server/crossSiteRequest";
import { changeInvitations } from "../../../../../lib/server/ruleLock";
import { redirectWithRequestId } from "../../../../../lib/server/redirectWithRequestId";
import { readOneTimeLinkToken } from "../../../../../lib/server/oneTimeLinkToken";
import {
  inviteConfirmPath,
  inviteVerifyPath,
  stakeholderWrongAccountLoginPath,
} from "../../../../../lib/create/confirmLinkPaths";
import {
  INVITE_COPY_QUERY,
  INVITE_COPY_VALUE,
  inviteExpiredPath,
  invitedRulePath,
} from "../../../../../lib/create/invitePaths";

const SCOPE = "invites.ruleStakeholder.verify";

export async function GET(request: NextRequest) {
  return handleStakeholderInviteVerify(request, "get");
}

export async function POST(request: NextRequest) {
  return handleStakeholderInviteVerify(request, "post");
}

async function handleStakeholderInviteVerify(
  request: NextRequest,
  mode: "get" | "post",
) {
  const requestId = getOrCreateRequestId(request);

  const refusal = refuseCrossSiteWrite(request);
  if (refusal) return withRequestId(refusal, requestId);

  if (!isDatabaseConfigured()) {
    const res = dbUnavailable();
    res.headers.set(REQUEST_ID_HEADER, requestId);
    return res;
  }

  try {
    const token = await readOneTimeLinkToken(request);
    if (!token) {
      return redirectWithRequestId(
        request,
        "/login?error=invalid_link",
        requestId,
        redirectStatus(mode),
      );
    }

    let pepper: string;
    try {
      pepper = getSessionPepper();
    } catch (err) {
      logRouteError(SCOPE, requestId, err, { phase: "getSessionPepper" });
      return redirectWithRequestId(
        request,
        "/login?error=server",
        requestId,
        redirectStatus(mode),
      );
    }

    const tokenHash = hashSessionToken(token, pepper);
    const copy =
      request.nextUrl.searchParams.get(INVITE_COPY_QUERY) === INVITE_COPY_VALUE;

    const row = await prisma.ruleStakeholder.findUnique({
      where: { inviteTokenHash: tokenHash },
      select: {
        id: true,
        email: true,
        userId: true,
        user: { select: { email: true } },
        ruleId: true,
        inviteExpiresAt: true,
        acceptedAt: true,
      },
    });

    if (!row) {
      return redirectWithRequestId(
        request,
        inviteExpiredPath(token),
        requestId,
        redirectStatus(mode),
      );
    }

    const isTheirs = (user: { id: string; email: string }) =>
      row.userId
        ? user.id === row.userId
        : user.email.trim().toLowerCase() === row.email;
    const login = await getSession();
    if (login && !isTheirs(login.user)) {
      return redirectWithRequestId(
        request,
        stakeholderWrongAccountLoginPath({ token, copy }),
        requestId,
        redirectStatus(mode),
      );
    }

    const dest = invitedRulePath(row.ruleId, { copy });
    const invited = login ? null : await getInviteSession();
    const openedRuleIds =
      invited && isTheirs(invited.user) ? invited.ruleIds : [];
    // An accepted invitation is its account's. Once that account has another
    // address, the link alone logs nobody in.
    const needsLogin = copyAddress(row) !== row.email;

    if (row.acceptedAt || needsLogin) {
      if (login || openedRuleIds.includes(row.ruleId)) {
        return redirectWithRequestId(
          request,
          dest,
          requestId,
          redirectStatus(mode),
        );
      }
      if (needsLogin) {
        return redirectWithRequestId(
          request,
          `/login?next=${encodeURIComponent(dest)}`,
          requestId,
          redirectStatus(mode),
        );
      }
      return redirectWithRequestId(
        request,
        inviteExpiredPath(token),
        requestId,
        redirectStatus(mode),
      );
    }

    if (!row.inviteExpiresAt || row.inviteExpiresAt < new Date()) {
      return redirectWithRequestId(
        request,
        inviteExpiredPath(token),
        requestId,
        redirectStatus(mode),
      );
    }

    if (mode === "get") {
      return redirectWithRequestId(
        request,
        inviteConfirmPath(token, { copy }),
        requestId,
      );
    }

    const userId =
      row.userId ??
      login?.user.id ??
      (
        await prisma.user.upsert({
          where: { email: row.email },
          create: { email: row.email },
          update: {},
        })
      ).id;

    // Also while the Rule is being deleted: it stays readable for everyone on
    // the list until their PDF is out, and accepting takes nobody off it.
    const accepted = await changeInvitations(
      prisma,
      row.ruleId,
      async (tx) => {
        // The lock on the account keeps its address until this is stored.
        const hasAddress = await tx.user.count({
          where: { id: userId, email: row.email },
        });
        if (!hasAddress) return false;
        const { count } = await tx.ruleStakeholder.updateMany({
          where: { id: row.id, OR: [{ userId: null }, { userId }] },
          data: { userId, acceptedAt: new Date(), sendingAt: null },
        });
        return count > 0;
      },
      { linkedUserId: userId },
    );
    // Something changed since the read above, so the link is looked at again.
    if (!accepted) {
      return redirectWithRequestId(
        request,
        inviteVerifyPath(token, { copy }),
        requestId,
        303,
      );
    }

    if (!login) {
      const { token: sessionToken, expiresAt } = await createSessionForUser(
        userId,
        { inviteRuleIds: [...openedRuleIds, row.ruleId] },
      );
      await setSessionCookie(sessionToken, expiresAt);
    }

    return redirectWithRequestId(request, dest, requestId, 303);
  } catch (err) {
    logRouteError(SCOPE, requestId, err);
    return redirectWithRequestId(
      request,
      "/login?error=server",
      requestId,
      redirectStatus(mode),
    );
  }
}

function redirectStatus(mode: "get" | "post"): 303 | 307 {
  return mode === "post" ? 303 : 307;
}
