import { NextRequest } from "next/server";
import { prisma } from "../../../../../lib/server/db";
import {
  getSessionPepper,
  isDatabaseConfigured,
} from "../../../../../lib/server/env";
import { hashSessionToken } from "../../../../../lib/server/hash";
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

    const login = await getSession();
    if (login && login.user.email.trim().toLowerCase() !== row.email) {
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
      invited?.user.email.trim().toLowerCase() === row.email
        ? invited.ruleIds
        : [];

    if (row.acceptedAt) {
      if (login || openedRuleIds.includes(row.ruleId)) {
        return redirectWithRequestId(
          request,
          dest,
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

    const user = await prisma.user.upsert({
      where: { email: row.email },
      create: { email: row.email },
      update: {},
    });

    // Also while the Rule is being deleted: it stays readable for everyone on
    // the list until their PDF is out, and accepting takes nobody off it.
    const accepted = await changeInvitations(
      prisma,
      row.ruleId,
      (tx) =>
        tx.ruleStakeholder.updateMany({
          where: { id: row.id },
          data: {
            userId: user.id,
            acceptedAt: new Date(),
            sendingAt: null,
          },
        }),
      { linkedUserId: user.id },
    );
    // Taken off the list since the read above.
    if (!accepted?.count) {
      return redirectWithRequestId(
        request,
        inviteExpiredPath(token),
        requestId,
        303,
      );
    }

    if (!login) {
      const { token: sessionToken, expiresAt } = await createSessionForUser(
        user.id,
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
