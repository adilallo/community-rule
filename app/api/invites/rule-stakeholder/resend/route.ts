import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../../lib/server/db";
import {
  getSessionPepper,
  isDatabaseConfigured,
} from "../../../../../lib/server/env";
import { isInviteToDeletedRule } from "../../../../../lib/server/deletedRuleInvites";
import { hashSessionToken, newSessionToken } from "../../../../../lib/server/hash";
import {
  copyAddress,
  hasCopyAddress,
} from "../../../../../lib/server/invitedReaders";
import { sendRuleStakeholderInviteEmail } from "../../../../../lib/server/mail";
import {
  agreementForInvite,
  logoForInvite,
} from "../../../../../lib/server/inviteSending";
import { apiRoute } from "../../../../../lib/server/apiRoute";
import { logRouteError } from "../../../../../lib/server/requestId";
import { stakeholderInviteVerifyUrl } from "../../../../../lib/server/ruleStakeholderInviteOps";
import { STAKEHOLDER_INVITE_TTL_MS } from "../../../../../lib/server/ruleStakeholders";
import {
  dbUnavailable,
  errorJson,
  rateLimited,
  serverMisconfigured,
} from "../../../../../lib/server/responses";
import { changeInvitations } from "../../../../../lib/server/ruleLock";
import { rateLimitKey } from "../../../../../lib/server/rateLimit";
import { getPublicOrigin } from "../../../../../lib/server/publicOrigin";
import { readLimitedJson } from "../../../../../lib/server/validation/requestBody";
import { jsonFromZodError } from "../../../../../lib/server/validation/zodHttp";
import { resendExpiredStakeholderInviteBodySchema } from "../../../../../lib/server/validation/createFlowSchemas";

function clientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown"
  );
}

export const POST = apiRoute(
  "invites.ruleStakeholder.resendExpired",
  async (request: NextRequest, _ctx, { requestId }) => {
    if (!isDatabaseConfigured()) {
      return dbUnavailable();
    }

    const body = await readLimitedJson(request);
    if (body.ok === false) return body.response;
    const parsed = resendExpiredStakeholderInviteBodySchema.safeParse(body.value);
    if (!parsed.success) return jsonFromZodError(parsed.error);

    const { token, email } = parsed.data;
    const rl = rateLimitKey(
      `invite-resend-expired:${clientIp(request)}:${email}`,
      60_000,
    );
    if (rl.ok === false) {
      return rateLimited(rl.retryAfterMs);
    }

    let pepper: string;
    try {
      pepper = getSessionPepper();
    } catch (err) {
      logRouteError("invites.ruleStakeholder.resendExpired", requestId, err, {
        phase: "getSessionPepper",
      });
      return serverMisconfigured();
    }

    /** For when no mail goes out. Must not differ by the address asked for. */
    const nothingSent = async () =>
      NextResponse.json(
        (await isInviteToDeletedRule(prisma, token))
          ? { ok: true, ruleDeleted: true }
          : { ok: true },
      );

    const tokenHash = hashSessionToken(token, pepper);
    const row = await prisma.ruleStakeholder.findUnique({
      where: { inviteTokenHash: tokenHash },
      select: {
        id: true,
        ruleId: true,
        email: true,
        inviteTokenHash: true,
        inviteExpiresAt: true,
        acceptedAt: true,
        user: { select: { email: true } },
        invitedBy: { select: { email: true } },
        rule: {
          select: {
            title: true,
            summary: true,
            document: true,
            deletingSince: true,
            user: { select: { email: true } },
          },
        },
      },
    });

    const inviterEmail = row?.invitedBy?.email ?? row?.rule.user?.email;
    // The invitation names who sent it, so without an address it cannot go out.
    if (
      !row ||
      row.email !== email ||
      copyAddress(row) !== email ||
      !inviterEmail ||
      row.rule.deletingSince
    ) {
      return nothingSent();
    }

    const prevHash = row.inviteTokenHash;
    const prevExp = row.inviteExpiresAt;
    const prevAcceptedAt = row.acceptedAt;
    const nextToken = newSessionToken();
    const newHash = hashSessionToken(nextToken, pepper);
    const newExp = new Date(Date.now() + STAKEHOLDER_INVITE_TTL_MS);

    const marked = await changeInvitations(
      prisma,
      row.ruleId,
      async (tx, rule) => {
        if (rule.deletingSince) return false;
        const { count } = await tx.ruleStakeholder.updateMany({
          where: {
            id: row.id,
            inviteTokenHash: prevHash,
            ...hasCopyAddress(email),
          },
          data: {
            inviteTokenHash: newHash,
            inviteExpiresAt: newExp,
            acceptedAt: null,
            // Whoever holds the link was mailed it.
            sendingAt: null,
          },
        });
        return count > 0;
      },
    );
    if (!marked) {
      return nothingSent();
    }

    const origin = getPublicOrigin(request);
    const verifyUrl = stakeholderInviteVerifyUrl(origin, nextToken);
    try {
      const logo = await logoForInvite(
        row.id,
        "invites.ruleStakeholder.resendExpired",
        requestId,
      );
      const agreement = await agreementForInvite(row.id);
      if (!agreement) return NextResponse.json({ ok: true });
      await sendRuleStakeholderInviteEmail({
        to: row.email,
        verifyUrl,
        origin,
        communityName: row.rule.title,
        inviterEmail,
        agreement,
        logo,
        summary: row.rule.summary,
        document: row.rule.document,
      });
    } catch (err) {
      logRouteError("invites.ruleStakeholder.resendExpired", requestId, err, {
        phase: "sendRuleStakeholderInviteEmail",
      });
      await changeInvitations(prisma, row.ruleId, (tx) =>
        tx.ruleStakeholder.updateMany({
          where: { id: row.id, inviteTokenHash: newHash },
          data: {
            inviteTokenHash: prevHash,
            inviteExpiresAt: prevExp,
            acceptedAt: prevAcceptedAt,
          },
        }),
      ).catch(() => {});
      return errorJson(
        "mail_failed",
        "Invitations were not sent",
        502,
      );
    }

    return NextResponse.json({ ok: true });
  },
);
