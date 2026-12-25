import { NextRequest } from "next/server";
import type { MagicLinkToken, Prisma } from "@prisma/client";
import { prisma } from "../../../../../lib/server/db";
import {
  getSessionPepper,
  isDatabaseConfigured,
} from "../../../../../lib/server/env";
import { hashSessionToken } from "../../../../../lib/server/hash";
import {
  createSessionForUser,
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
import { safeInternalPath } from "../../../../../lib/safeInternalPath";
import { magicLinkConfirmPath } from "../../../../../lib/create/confirmLinkPaths";
import { parseClaimHashList } from "../../../../../lib/server/guestRuleClaim";
import { linkUploadsToDraft } from "../../../../../lib/server/uploads/linkUploads";
import { wouldEmptyCreateFlowDraft } from "../../../../../lib/create/draftHydrationUtils";
import { migrateLegacyCreateFlowState } from "../../../../../lib/create/migrateLegacyCreateFlowState";
import type { CreateFlowState } from "../../../../(app)/create/types";

const SCOPE = "auth.magicLink.verify";

export async function GET(request: NextRequest) {
  return handleMagicLinkVerify(request, "get");
}

export async function POST(request: NextRequest) {
  return handleMagicLinkVerify(request, "post");
}

/**
 * One transaction: the link carries the only server copy of a guest's draft,
 * so it is spent only if that draft reaches the account.
 *
 * @returns null when another request spent the link first.
 */
async function spendMagicLink(row: MagicLinkToken) {
  return prisma.$transaction(async (tx) => {
    const claimed = await tx.magicLinkToken.deleteMany({
      where: { id: row.id },
    });
    if (claimed.count === 0) return null;

    const user = await tx.user.upsert({
      where: { email: row.email },
      create: { email: row.email },
      update: {},
    });

    if (row.draftPayload == null) return { user, draft: null };

    const existing = await tx.ruleDraft.findUnique({
      where: { userId: user.id },
    });
    if (
      existing &&
      wouldEmptyCreateFlowDraft(
        draftStateFromJson(row.draftPayload),
        draftStateFromJson(existing.payload),
      )
    ) {
      return { user, draft: null };
    }

    const payload = row.draftPayload as Prisma.InputJsonValue;
    const draft = await tx.ruleDraft.upsert({
      where: { userId: user.id },
      create: { userId: user.id, payload },
      update: { payload },
    });
    return { user, draft };
  });
}

function draftStateFromJson(value: Prisma.JsonValue): CreateFlowState {
  return value && typeof value === "object" && !Array.isArray(value)
    ? migrateLegacyCreateFlowState(value as Record<string, unknown>)
    : {};
}

async function handleMagicLinkVerify(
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

    const row = await prisma.magicLinkToken.findUnique({
      where: { tokenHash },
    });

    if (!row) {
      return redirectWithRequestId(
        request,
        "/login?error=invalid_link",
        requestId,
        redirectStatus(mode),
      );
    }

    if (row.expiresAt < new Date()) {
      return redirectWithRequestId(
        request,
        "/login?error=expired_link",
        requestId,
        redirectStatus(mode),
      );
    }

    if (mode === "get") {
      return redirectWithRequestId(
        request,
        magicLinkConfirmPath(token),
        requestId,
      );
    }

    const spent = await spendMagicLink(row);
    if (!spent) {
      return redirectWithRequestId(
        request,
        "/login?error=invalid_link",
        requestId,
        redirectStatus(mode),
      );
    }
    const { user, draft } = spent;

    if (draft) {
      await linkUploadsToDraft({
        draftId: draft.id,
        payload: draft.payload,
        userId: user.id,
      });
    }

    const { token: sessionToken, expiresAt } = await createSessionForUser(
      user.id,
      {
        kind: "login",
        pendingGuestClaimHashes: parseClaimHashList(row.guestClaimHashes),
      },
    );
    await setSessionCookie(sessionToken, expiresAt);

    const dest = safeInternalPath(row.nextPath);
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
