import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../../../../lib/server/db";
import {
  getSessionPepper,
  isDatabaseConfigured,
} from "../../../../../../../lib/server/env";
import { hashSessionToken, newSessionToken } from "../../../../../../../lib/server/hash";
import {
  inviteStatus,
  sendMarkedInvite,
  whileMarkedSending,
} from "../../../../../../../lib/server/inviteSending";
import { sendingStoppedBefore } from "../../../../../../../lib/server/inviteSendingTime";
import { apiRoute } from "../../../../../../../lib/server/apiRoute";
import { logRouteError } from "../../../../../../../lib/server/requestId";
import { stakeholderInviteVerifyUrl } from "../../../../../../../lib/server/ruleStakeholderInviteOps";
import { STAKEHOLDER_INVITE_TTL_MS } from "../../../../../../../lib/server/ruleStakeholders";
import {
  conflict,
  dbUnavailable,
  errorJson,
  notFound,
  rateLimited,
  serverMisconfigured,
  unauthorized,
} from "../../../../../../../lib/server/responses";
import {
  RULE_READER_SELECT,
  refuseRuleRequest,
} from "../../../../../../../lib/server/ruleAccess";
import {
  changeInvitations,
  changeOwnInvitations,
} from "../../../../../../../lib/server/ruleLock";
import { getSessionUser } from "../../../../../../../lib/server/session";
import { rateLimitKey } from "../../../../../../../lib/server/rateLimit";
import {
  ACCOUNT_INVITE_CAP_MESSAGE,
  capReached,
  consumeAccountInvites,
} from "../../../../../../../lib/server/accountCaps";
import { getPublicOrigin } from "../../../../../../../lib/server/publicOrigin";

type RouteContext = { params: Promise<{ id: string; stakeholderId: string }> };

const STILL_SENDING_MESSAGE = "That invitation is still being sent.";

export const POST = apiRoute<RouteContext>(
  "rules.stakeholders.resend",
  async (request: NextRequest, context, { requestId }) => {
    if (!isDatabaseConfigured()) {
      return dbUnavailable();
    }

    const user = await getSessionUser();
    if (!user) {
      return unauthorized();
    }

    const { id: ruleId, stakeholderId } = await context.params;

    const row = await prisma.ruleStakeholder.findFirst({
      where: { id: stakeholderId, ruleId },
      select: {
        id: true,
        email: true,
        userId: true,
        inviteTokenHash: true,
        inviteExpiresAt: true,
        invitedAt: true,
        acceptedAt: true,
        sendingAt: true,
        rule: {
          select: {
            ...RULE_READER_SELECT,
            title: true,
            summary: true,
            document: true,
          },
        },
      },
    });

    if (!row) {
      return notFound();
    }
    if (row.rule.userId !== user.id) {
      return refuseRuleRequest(row.rule, user);
    }
    const status = inviteStatus(row);
    if (status === "accepted") {
      return errorJson(
        "validation_error",
        "This person already accepted the invitation",
        400,
      );
    }

    if (status === "sending") {
      return conflict(STILL_SENDING_MESSAGE);
    }

    const rl = rateLimitKey(`rule-stakeholders-resend:${row.id}`, 60_000);
    if (rl.ok === false) {
      return rateLimited(rl.retryAfterMs);
    }

    if (!(await consumeAccountInvites(user.id, 1))) {
      return capReached(ACCOUNT_INVITE_CAP_MESSAGE);
    }

    let pepper: string;
    try {
      pepper = getSessionPepper();
    } catch (err) {
      logRouteError("rules.stakeholders.resend", requestId, err, {
        phase: "getSessionPepper",
      });
      return serverMisconfigured();
    }

    const token = newSessionToken();
    const newHash = hashSessionToken(token, pepper);
    const marked = await changeOwnInvitations(
      prisma,
      { ruleId, ownerId: user.id },
      (tx) =>
        tx.ruleStakeholder.updateMany({
          where: {
            id: row.id,
            userId: null,
            acceptedAt: null,
            OR: [
              { sendingAt: null },
              { sendingAt: { lt: sendingStoppedBefore() } },
            ],
          },
          data: {
            inviteTokenHash: newHash,
            inviteExpiresAt: new Date(Date.now() + STAKEHOLDER_INVITE_TTL_MS),
            invitedAt: new Date(),
            sendingAt: new Date(),
          },
        }),
    );
    if (!marked) {
      return notFound();
    }
    if (marked.count === 0) {
      return conflict(STILL_SENDING_MESSAGE);
    }

    const origin = getPublicOrigin(request);
    const outcome = await whileMarkedSending(ruleId, new Set([row.id]), () =>
      sendMarkedInvite({
        id: row.id,
        ruleId,
        mail: {
          to: row.email,
          verifyUrl: stakeholderInviteVerifyUrl(origin, token),
          origin,
          communityName: row.rule.title,
          inviterEmail: user.email,
          summary: row.rule.summary,
          document: row.rule.document,
        },
        scope: "rules.stakeholders.resend",
        requestId,
      }),
    );
    if (outcome === "failed" || outcome === "ruleDeleted") {
      // Also for a deleted Rule: with the new `sendingAt` this person would
      // count as never invited and miss their PDF.
      await changeInvitations(prisma, ruleId, (tx) =>
        tx.ruleStakeholder.updateMany({
          where: { id: row.id, inviteTokenHash: newHash },
          data: {
            inviteTokenHash: row.inviteTokenHash,
            inviteExpiresAt: row.inviteExpiresAt,
            invitedAt: row.invitedAt,
            sendingAt: row.sendingAt,
          },
        }),
      ).catch(() => {});
      if (outcome === "ruleDeleted") {
        return notFound();
      }
      return errorJson(
        "mail_failed",
        "Invitations were not sent",
        502,
      );
    }

    return NextResponse.json({ ok: true });
  },
);
