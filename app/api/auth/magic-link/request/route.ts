import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "../../../../../lib/server/db";
import {
  getSessionPepper,
  isDatabaseConfigured,
} from "../../../../../lib/server/env";
import {
  hashSessionToken,
  newSessionToken,
} from "../../../../../lib/server/hash";
import {
  sendMagicLinkEmail,
  sendSaveProgressEmail,
} from "../../../../../lib/server/mail";
import {
  rateLimitCoolingDown,
  rateLimitHits,
  rateLimitHitsCheck,
  rateLimitKey,
  rateLimitRelease,
} from "../../../../../lib/server/rateLimit";
import {
  dbUnavailable,
  errorJson,
  rateLimited,
  serverMisconfigured,
} from "../../../../../lib/server/responses";
import {
  overReaderCap,
  readerCapReached,
} from "../../../../../lib/server/accountCaps";
import {
  LOGIN_LINKS_IP_PER_HOUR,
  LOGIN_LINKS_IP_PER_MINUTE,
} from "../../../../../lib/server/loginLinkLimits";
import { logRouteError } from "../../../../../lib/server/requestId";
import { apiRoute } from "../../../../../lib/server/apiRoute";
import { emailAddressSchema } from "../../../../../lib/emailAddress";
import { SHOWN_ACCOUNT_HEADER } from "../../../../../lib/shownAccountHeader";
import { safeInternalPath } from "../../../../../lib/safeInternalPath";
import { getPublicOrigin } from "../../../../../lib/server/publicOrigin";
import { magicLinkRequestBodySchema } from "../../../../../lib/server/validation/createFlowSchemas";
import { readLimitedJson } from "../../../../../lib/server/validation/requestBody";
import { jsonFromZodError } from "../../../../../lib/server/validation/zodHttp";
import { MAGIC_LINK_TTL_MS } from "../../../../../lib/privacyRetention";
import { countSaveLink } from "../../../../../lib/server/weeklyCounts";
import { snapshotGuestClaimHashesFromCookie } from "../../../../../lib/server/guestRuleClaim";
import { uploadIdsForLoginLink } from "../../../../../lib/server/uploads/linkUploads";
import { holdUploads } from "../../../../../lib/server/uploads/uploadsLock";
import { isDraftReturnPath } from "../../../../(app)/create/utils/createFlowPaths";

const EMAIL_MIN_INTERVAL_MS = 60 * 1000;
/** Save your progress offers to send again this long after its email. */
const SAVE_RESEND_MIN_INTERVAL_MS = 30 * 1000;
/**
 * One early send per address in this time. The browser says which request is a
 * save, so without this anyone could halve the wait above.
 */
const EARLY_SAVE_RESEND_WINDOW_MS = 15 * 60 * 1000;
const SCOPE = "auth.magicLink.request";

function tidyEmail(raw: unknown): string | null {
  return typeof raw === "string" ? raw.trim().toLowerCase() : null;
}

/**
 * Save your progress and the Log in dialog share this route. A draft that keeps
 * this same address was saved to it before, or is being saved to it now.
 */
function isSaveProgressRequest(
  email: string,
  nextPath: string | null,
  draft: { communitySaveEmail?: string } | undefined,
): boolean {
  return (
    nextPath != null &&
    isDraftReturnPath(nextPath) &&
    tidyEmail(draft?.communitySaveEmail) === email
  );
}

/**
 * A draft that belongs to an account goes only to the address that account has
 * now. The request names the account; one made with nobody logged in names none.
 */
async function goesToOwnAddress(
  request: NextRequest,
  email: string,
): Promise<boolean> {
  const account = request.headers.get(SHOWN_ACCOUNT_HEADER);
  if (!account) return true;
  const owner = await prisma.user.findUnique({
    where: { id: account },
    select: { email: true },
  });
  return tidyEmail(owner?.email) === email;
}

/** Each has its own key, because a window forgets every hit older than itself. */
const NETWORK_LIMITS = [
  {
    key: "magic-ip-minute",
    max: LOGIN_LINKS_IP_PER_MINUTE,
    windowMs: 60 * 1000,
  },
  {
    key: "magic-ip-hour",
    max: LOGIN_LINKS_IP_PER_HOUR,
    windowMs: 60 * 60 * 1000,
  },
];

/** 0 when this network may ask for another link now. */
function networkWaitMs(ip: string): number {
  return Math.max(
    ...NETWORK_LIMITS.map(({ key, max, windowMs }) => {
      const room = rateLimitHitsCheck(`${key}:${ip}`, max, windowMs);
      return room.ok === false ? room.retryAfterMs : 0;
    }),
  );
}

function countForNetwork(ip: string): void {
  for (const { key, max, windowMs } of NETWORK_LIMITS) {
    rateLimitHits(`${key}:${ip}`, max, windowMs);
  }
}

export const POST = apiRoute(SCOPE, async (request: NextRequest, _ctx, { requestId }) => {
  if (!isDatabaseConfigured()) {
    return dbUnavailable();
  }

  const body = await readLimitedJson(request);
  if (body.ok === false) {
    return body.response;
  }

  const parsed = magicLinkRequestBodySchema.safeParse(body.value);
  if (!parsed.success) {
    return jsonFromZodError(parsed.error);
  }

  const checked = emailAddressSchema.safeParse(parsed.data.email);
  if (!checked.success) {
    return errorJson("validation_error", "Valid email required", 400, {
      details: { field: "email" },
    });
  }
  const email = checked.data;
  if (overReaderCap(parsed.data.draft?.stakeholderEmails, email)) {
    return readerCapReached();
  }

  const nextPath = parsed.data.next
    ? safeInternalPath(parsed.data.next)
    : null;
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";

  const isSave = isSaveProgressRequest(email, nextPath, parsed.data.draft);
  const emailKey = `magic-email:${email}`;
  const earlySaveKey = `magic-email-early-save:${email}`;
  const failedSaveKey = `magic-email-failed-save:${email}`;
  const lastSaveFailed =
    isSave && rateLimitCoolingDown(failedSaveKey, EARLY_SAVE_RESEND_WINDOW_MS);
  const emailInterval = lastSaveFailed
    ? 0
    : isSave && !rateLimitCoolingDown(earlySaveKey, EARLY_SAVE_RESEND_WINDOW_MS)
      ? SAVE_RESEND_MIN_INTERVAL_MS
      : EMAIL_MIN_INTERVAL_MS;
  const isEarly = rateLimitCoolingDown(emailKey, EMAIL_MIN_INTERVAL_MS);

  // A refusal under one limit must not use up another.
  if (!rateLimitCoolingDown(emailKey, emailInterval)) {
    const wait = networkWaitMs(ip);
    if (wait > 0) return rateLimited(wait, { limit: "network" });
  }
  const rlEmail = rateLimitKey(emailKey, emailInterval);
  if (rlEmail.ok === false) {
    return rateLimited(rlEmail.retryAfterMs);
  }
  countForNetwork(ip);
  if (isEarly) rateLimitKey(earlySaveKey, EARLY_SAVE_RESEND_WINDOW_MS);
  rateLimitRelease(failedSaveKey);

  let pepper: string;
  try {
    pepper = getSessionPepper();
  } catch {
    return serverMisconfigured();
  }

  const token = newSessionToken();
  const tokenHash = hashSessionToken(token, pepper);
  const expiresAt = new Date(Date.now() + MAGIC_LINK_TTL_MS);

  const guestClaimHashes = await snapshotGuestClaimHashesFromCookie();

  const draft =
    parsed.data.draft && (await goesToOwnAddress(request, email))
      ? parsed.data.draft
      : undefined;
  const draftPayload = draft as Prisma.InputJsonValue | undefined;
  const isSavedDraft = isSave && draft !== undefined;

  const draftUploadIds = await uploadIdsForLoginLink(draftPayload);

  const [, created] = await prisma.$transaction([
    holdUploads(prisma),
    prisma.magicLinkToken.create({
      data: {
        email,
        tokenHash,
        expiresAt,
        nextPath: nextPath ?? undefined,
        ...(draftPayload !== undefined ? { draftPayload } : {}),
        draftUploadIds,
        ...(guestClaimHashes.length > 0 ? { guestClaimHashes } : {}),
      },
    }),
  ]);

  const origin = getPublicOrigin(request);
  const verifyUrl = `${origin}/api/auth/magic-link/verify?token=${encodeURIComponent(token)}`;

  try {
    if (isSavedDraft) {
      await sendSaveProgressEmail({
        to: email,
        verifyUrl,
        origin,
        communityName: draft?.title,
      });
    } else {
      await sendMagicLinkEmail(email, verifyUrl, origin);
    }
  } catch (err) {
    logRouteError(SCOPE, requestId, err, { phase: "sendMagicLinkEmail" });
    await prisma.magicLinkToken.deleteMany({ where: { id: created.id } });
    // Nothing reached the person, so "try again" need not wait for the address.
    if (isSave) rateLimitKey(failedSaveKey, 0);
    return errorJson("mail_failed", "Could not send email", 502);
  }

  if (isSavedDraft) {
    await countSaveLink(async () => {
      const earlier = await prisma.magicLinkToken.findMany({
        where: { email, id: { not: created.id } },
        select: { nextPath: true, draftPayload: true },
      });
      return !earlier.some((link) =>
        isSaveProgressRequest(
          email,
          link.nextPath,
          link.draftPayload as { communitySaveEmail?: string } | undefined,
        ),
      );
    });
  }

  // Older links go only once the new one is out, or a failed send would leave
  // the person with no working link. A leftover link still expires by itself.
  try {
    await prisma.magicLinkToken.deleteMany({
      where: { email, createdAt: { lt: created.createdAt } },
    });
  } catch (err) {
    logRouteError(SCOPE, requestId, err, { phase: "deleteOlderLinks" });
  }

  return NextResponse.json({ ok: true });
});
