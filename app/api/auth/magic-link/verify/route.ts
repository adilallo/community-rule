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
import { withLinkRevision } from "../../../../(app)/create/utils/createFlowPaths";
import { parseClaimHashList } from "../../../../../lib/server/guestRuleClaim";
import { linkUploadsToDraft } from "../../../../../lib/server/uploads/linkUploads";
import {
  DRAFT_TRANSACTION_TIMEOUT_MS,
  lockedDraft,
} from "../../../../../lib/server/ruleDrafts";
import { linkDraftOutcome } from "../../../../../lib/server/loginLinkDraft";

const SCOPE = "auth.magicLink.verify";

export async function GET(request: NextRequest) {
  return handleMagicLinkVerify(request, "get");
}

export async function POST(request: NextRequest) {
  return handleMagicLinkVerify(request, "post");
}

/** What the person pressed, and which save of the account's draft they saw. */
type DraftChoice = { draft: "keep" | "replace"; revision: string };

async function readDraftChoice(
  request: NextRequest,
): Promise<DraftChoice | null> {
  try {
    // A copy: the token may have to be read from this same body.
    const form = await request.clone().formData();
    const draft = form.get("draft");
    const revision = form.get("revision");
    if (draft !== "keep" && draft !== "replace") return null;
    return typeof revision === "string" ? { draft, revision } : null;
  } catch {
    return null;
  }
}

/** Thrown to undo the transaction, so asking spends nothing. */
class DraftQuestion extends Error {
  readonly draftGone: boolean;

  constructor({ draftGone }: { draftGone: boolean }) {
    super();
    this.draftGone = draftGone;
  }
}

/**
 * One transaction: the link carries the only server copy of a guest's draft,
 * so it is spent only if that draft reaches the account or the person chose
 * to let it go.
 *
 * @returns null when another request spent the link first.
 * @throws DraftQuestion when the account has another draft that was not chosen
 * about, or the draft that was chosen about has changed or is gone.
 */
async function spendMagicLink(row: MagicLinkToken, choice: DraftChoice | null) {
  return prisma.$transaction(
    async (tx) => {
      const claimed = await tx.magicLinkToken.deleteMany({
        where: { id: row.id },
      });
      if (claimed.count === 0) return null;

      const user = await tx.user.upsert({
        where: { email: row.email },
        create: { email: row.email },
        update: {},
      });

      if (row.draftPayload == null) {
        return { user, draft: null, nextPath: row.nextPath };
      }

      const existing = await lockedDraft(tx, user.id);
      const outcome = linkDraftOutcome(row.draftPayload, existing);
      // Before anything is saved: "Keep my draft" about a draft that is gone
      // would otherwise bring in the one the person turned down.
      if (choice && choice.revision !== existing?.updatedAt.toISOString()) {
        throw new DraftQuestion({ draftGone: outcome !== "ask" });
      }
      if (outcome === "keep") {
        return { user, draft: null, nextPath: row.nextPath };
      }
      if (outcome === "ask") {
        if (!choice) throw new DraftQuestion({ draftGone: false });
        // The link's own page would bring back the draft that was let go.
        if (choice.draft === "keep") {
          return { user, draft: null, nextPath: "/profile" };
        }
      }

      const payload = row.draftPayload as Prisma.InputJsonValue;
      const draft = await tx.ruleDraft.upsert({
        where: { userId: user.id },
        create: { userId: user.id, payload },
        update: { payload },
      });
      const revision = draft.updatedAt.toISOString();
      return {
        user,
        draft,
        nextPath: row.nextPath && withLinkRevision(row.nextPath, revision),
      };
    },
    { timeout: DRAFT_TRANSACTION_TIMEOUT_MS },
  );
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

  let token: string | null = null;
  try {
    const choice = mode === "post" ? await readDraftChoice(request) : null;
    token = await readOneTimeLinkToken(request);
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

    const spent = await spendMagicLink(row, choice);
    if (!spent) {
      return redirectWithRequestId(
        request,
        "/login?error=invalid_link",
        requestId,
        redirectStatus(mode),
      );
    }
    const { user, draft, nextPath } = spent;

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

    const dest = safeInternalPath(nextPath);
    return redirectWithRequestId(request, dest, requestId, 303);
  } catch (err) {
    if (err instanceof DraftQuestion && token) {
      return redirectWithRequestId(
        request,
        magicLinkConfirmPath(token, { draftGone: err.draftGone }),
        requestId,
        303,
      );
    }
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
