import { NextRequest } from "next/server";
import { prisma } from "../../../../../lib/server/db";
import {
  getSessionPepper,
  isDatabaseConfigured,
} from "../../../../../lib/server/env";
import { hashSessionToken } from "../../../../../lib/server/hash";
import {
  createSessionForUser,
  getValidatedSessionTokenHashForUser,
  setSessionCookie,
} from "../../../../../lib/server/session";
import { dbUnavailable } from "../../../../../lib/server/responses";
import {
  REQUEST_ID_HEADER,
  getOrCreateRequestId,
  logRouteError,
  withRequestId,
} from "../../../../../lib/server/requestId";
import { refuseCrossSiteWrite } from "../../../../../lib/server/crossSiteRequest";
import { redirectWithRequestId } from "../../../../../lib/server/redirectWithRequestId";
import { readOneTimeLinkToken } from "../../../../../lib/server/oneTimeLinkToken";
import { emailChangeConfirmPath } from "../../../../../lib/create/confirmLinkPaths";

const SCOPE = "user.emailChange.verify";

export async function GET(request: NextRequest) {
  return handleEmailChangeVerify(request, "get");
}

export async function POST(request: NextRequest) {
  return handleEmailChangeVerify(request, "post");
}

async function handleEmailChangeVerify(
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
        "/profile?error=email_change_invalid",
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
        "/profile?error=email_change_server",
        requestId,
        redirectStatus(mode),
      );
    }

    const tokenHash = hashSessionToken(token, pepper);
    const row = await prisma.emailChangeToken.findUnique({
      where: { tokenHash },
    });

    if (!row || row.expiresAt < new Date()) {
      return redirectWithRequestId(
        request,
        "/profile?error=email_change_expired",
        requestId,
        redirectStatus(mode),
      );
    }

    if (mode === "get") {
      return redirectWithRequestId(
        request,
        emailChangeConfirmPath(token),
        requestId,
      );
    }

    const keepSessionTokenHash = await getValidatedSessionTokenHashForUser(
      row.userId,
    );

    try {
      await prisma.$transaction(async (tx) => {
        const claim = await tx.emailChangeToken.findUnique({
          where: { id: row.id },
        });
        if (!claim || claim.expiresAt < new Date()) {
          throw Object.assign(new Error("expired"), { __expired: true });
        }

        const taken = await tx.user.findFirst({
          where: {
            email: claim.newEmail,
            NOT: { id: claim.userId },
          },
        });
        if (taken) {
          await tx.emailChangeToken.delete({ where: { id: claim.id } });
          throw Object.assign(new Error("taken"), { __taken: true });
        }

        await tx.user.update({
          where: { id: claim.userId },
          data: { email: claim.newEmail },
        });
        await tx.emailChangeToken.delete({ where: { id: claim.id } });

        if (keepSessionTokenHash) {
          await tx.session.deleteMany({
            where: {
              userId: claim.userId,
              tokenHash: { not: keepSessionTokenHash },
            },
          });
        } else {
          await tx.session.deleteMany({
            where: { userId: claim.userId },
          });
        }
      });
    } catch (err: unknown) {
      if (
        err &&
        typeof err === "object" &&
        "__taken" in err &&
        (err as { __taken?: boolean }).__taken
      ) {
        return redirectWithRequestId(
          request,
          "/profile?error=email_change_taken",
          requestId,
          303,
        );
      }
      if (
        err &&
        typeof err === "object" &&
        "__expired" in err &&
        (err as { __expired?: boolean }).__expired
      ) {
        return redirectWithRequestId(
          request,
          "/profile?error=email_change_expired",
          requestId,
          303,
        );
      }
      logRouteError(SCOPE, requestId, err, { phase: "transaction" });
      return redirectWithRequestId(
        request,
        "/profile?error=email_change_server",
        requestId,
        303,
      );
    }

    if (!keepSessionTokenHash) {
      const { token: sessionToken, expiresAt } = await createSessionForUser(
        row.userId,
      );
      await setSessionCookie(sessionToken, expiresAt);
    }

    return redirectWithRequestId(
      request,
      "/profile?email_change=ok",
      requestId,
      303,
    );
  } catch (err) {
    logRouteError(SCOPE, requestId, err);
    return redirectWithRequestId(
      request,
      "/profile?error=email_change_server",
      requestId,
      redirectStatus(mode),
    );
  }
}

function redirectStatus(mode: "get" | "post"): 303 | 307 {
  return mode === "post" ? 303 : 307;
}
