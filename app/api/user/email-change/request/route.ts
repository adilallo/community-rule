import { NextRequest, NextResponse } from "next/server";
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
  sendEmailChangeEmail,
  sendEmailChangeNoticeToCurrentAddress,
} from "../../../../../lib/server/mail";
import {
  rateLimitCoolingDown,
  rateLimitKey,
} from "../../../../../lib/server/rateLimit";
import { apiRoute } from "../../../../../lib/server/apiRoute";
import { logRouteError } from "../../../../../lib/server/requestId";
import {
  dbUnavailable,
  errorJson,
  rateLimited,
  serverMisconfigured,
  unauthorized,
} from "../../../../../lib/server/responses";
import { getSession } from "../../../../../lib/server/session";
import { refuseOtherAccount } from "../../../../../lib/server/shownAccount";
import { getPublicOrigin } from "../../../../../lib/server/publicOrigin";
import { readLimitedJson } from "../../../../../lib/server/validation/requestBody";
import { emailChangeRequestBodySchema } from "../../../../../lib/server/validation/userEmailChangeSchemas";
import { jsonFromZodError } from "../../../../../lib/server/validation/zodHttp";
import { EMAIL_CHANGE_TTL_MS } from "../../../../../lib/privacyRetention";

const EMAIL_MIN_INTERVAL_MS = 60 * 1000;
const IP_MIN_INTERVAL_MS = 20 * 1000;
const SCOPE = "user.emailChange.request";

export const POST = apiRoute(SCOPE, async (request: NextRequest, _ctx, { requestId }) => {
  if (!isDatabaseConfigured()) {
    return dbUnavailable();
  }

  const session = await getSession();
  if (!session) {
    return unauthorized();
  }
  const user = session.user;

  const otherAccount = refuseOtherAccount(request, user.id);
  if (otherAccount) return otherAccount;

  const limited = await readLimitedJson(request);
  if (limited.ok === false) {
    return limited.response;
  }

  const parsed = emailChangeRequestBodySchema.safeParse(limited.value);
  if (!parsed.success) {
    return jsonFromZodError(parsed.error);
  }

  const { newEmail } = parsed.data;
  if (newEmail === user.email) {
    return errorJson(
      "validation_error",
      "New email must be different from your current email",
      400,
      { details: { field: "newEmail" } },
    );
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown";

  const limits: [key: string, minIntervalMs: number][] = [
    [`email-change-email:${newEmail}`, EMAIL_MIN_INTERVAL_MS],
    [`email-change-ip:${ip}`, IP_MIN_INTERVAL_MS],
    [`email-change-user:${user.id}`, EMAIL_MIN_INTERVAL_MS],
  ];
  // A refusal under one limit must not use up the others.
  const refusing = limits.find((limit) => rateLimitCoolingDown(...limit));
  for (const limit of refusing ? [refusing] : limits) {
    const allowed = rateLimitKey(...limit);
    if (allowed.ok === false) {
      return rateLimited(allowed.retryAfterMs);
    }
  }

  const existing = await prisma.user.findUnique({ where: { email: newEmail } });
  if (existing && existing.id !== user.id) {
    return errorJson(
      "validation_error",
      "That email is already used by another account",
      400,
      { details: { field: "newEmail" } },
    );
  }

  let pepper: string;
  try {
    pepper = getSessionPepper();
  } catch {
    return serverMisconfigured();
  }

  const token = newSessionToken();
  const tokenHash = hashSessionToken(token, pepper);
  const expiresAt = new Date(Date.now() + EMAIL_CHANGE_TTL_MS);

  const link = { newEmail, tokenHash, expiresAt };
  const earlierLink = await prisma.emailChangeToken.findUnique({
    where: { userId: user.id },
    select: { newEmail: true, tokenHash: true, expiresAt: true },
  });
  await prisma.emailChangeToken.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...link },
    update: link,
  });

  const origin = getPublicOrigin(request);
  const verifyUrl = `${origin}/api/user/email-change/verify?token=${encodeURIComponent(token)}`;

  try {
    await sendEmailChangeEmail(newEmail, verifyUrl, origin);
  } catch (err) {
    logRouteError(SCOPE, requestId, err, { phase: "sendEmailChangeEmail" });
    // One row per account: put an earlier link back so it still works.
    if (earlierLink) {
      await prisma.emailChangeToken.updateMany({
        where: { tokenHash },
        data: earlierLink,
      });
    } else {
      await prisma.emailChangeToken.deleteMany({ where: { tokenHash } });
    }
    return errorJson("mail_failed", "Could not send email", 502);
  }

  try {
    await sendEmailChangeNoticeToCurrentAddress(user.email);
  } catch (err) {
    logRouteError(SCOPE, requestId, err, {
      phase: "sendEmailChangeNoticeToCurrentAddress",
    });
  }

  return NextResponse.json({ ok: true });
});
