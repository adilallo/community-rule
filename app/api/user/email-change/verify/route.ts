import { NextRequest } from "next/server";
import { prisma } from "../../../../../lib/server/db";
import {
  getSessionPepper,
  isDatabaseConfigured,
} from "../../../../../lib/server/env";
import { hashSessionToken } from "../../../../../lib/server/hash";
import {
  createSessionForUser,
  getSessionUser,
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
import { restartCopies } from "../../../../../lib/server/ruleLock";
import { redirectWithRequestId } from "../../../../../lib/server/redirectWithRequestId";
import { readOneTimeLinkToken } from "../../../../../lib/server/oneTimeLinkToken";
import {
  emailChangeConfirmPath,
  emailChangeFailurePath,
  type EmailChangeFailure,
} from "../../../../../lib/create/confirmLinkPaths";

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

  const redirectWithFailure = async (failure: EmailChangeFailure) =>
    redirectWithRequestId(
      request,
      emailChangeFailurePath(failure, { isLoggedIn: await isLoggedIn() }),
      requestId,
      redirectStatus(mode),
    );

  try {
    const token = await readOneTimeLinkToken(request);
    if (!token) {
      return redirectWithFailure("invalid");
    }

    let pepper: string;
    try {
      pepper = getSessionPepper();
    } catch (err) {
      logRouteError(SCOPE, requestId, err, { phase: "getSessionPepper" });
      return redirectWithFailure("server");
    }

    const tokenHash = hashSessionToken(token, pepper);
    const row = await prisma.emailChangeToken.findUnique({
      where: { tokenHash },
    });

    if (!row || row.expiresAt < new Date()) {
      return redirectWithFailure("expired");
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

    const failure = await prisma.$transaction(
      async (tx): Promise<EmailChangeFailure | null> => {
        const claimed = await tx.emailChangeToken.deleteMany({
          where: { tokenHash },
        });
        if (claimed.count === 0) return "expired";

        const taken = await tx.user.findFirst({
          where: { email: row.newEmail, NOT: { id: row.userId } },
        });
        if (taken) return "taken";

        await tx.user.update({
          where: { id: row.userId },
          data: { email: row.newEmail },
        });
        await restartCopies(tx, row.userId);
        await tx.session.deleteMany({
          where: {
            userId: row.userId,
            ...(keepSessionTokenHash
              ? { tokenHash: { not: keepSessionTokenHash } }
              : {}),
          },
        });
        return null;
      },
    );
    if (failure) return redirectWithFailure(failure);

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
    return redirectWithFailure("server");
  }
}

async function isLoggedIn(): Promise<boolean> {
  try {
    return (await getSessionUser()) != null;
  } catch {
    return false;
  }
}

function redirectStatus(mode: "get" | "post"): 303 | 307 {
  return mode === "post" ? 303 : 307;
}
