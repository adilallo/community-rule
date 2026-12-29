import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../../lib/server/db";
import {
  getSessionPepper,
  isDatabaseConfigured,
} from "../../../../../lib/server/env";
import { rateLimitHits } from "../../../../../lib/server/rateLimit";
import { apiRoute } from "../../../../../lib/server/apiRoute";
import { logRouteError } from "../../../../../lib/server/requestId";
import {
  inviteStatus,
  sendingStoppedBefore,
} from "../../../../../lib/server/inviteSending";
import { createRuleStakeholderInviteAndSendMail } from "../../../../../lib/server/ruleStakeholderInviteOps";
import {
  conflict,
  dbUnavailable,
  errorJson,
  notFound,
  rateLimited,
  serverMisconfigured,
  unauthorized,
} from "../../../../../lib/server/responses";
import { getSessionUser } from "../../../../../lib/server/session";
import { getPublicOrigin } from "../../../../../lib/server/publicOrigin";
import {
  ACCOUNT_INVITE_CAP_MESSAGE,
  capReached,
  consumeAccountInvites,
  readerCapReached,
} from "../../../../../lib/server/accountCaps";
import {
  MAX_STAKEHOLDER_EMAILS,
  postRuleStakeholderBodySchema,
} from "../../../../../lib/server/validation/createFlowSchemas";
import { readLimitedJson } from "../../../../../lib/server/validation/requestBody";
import { jsonFromZodError } from "../../../../../lib/server/validation/zodHttp";

type RouteContext = { params: Promise<{ id: string }> };

/** One a second on average, so a corrected list goes out without waiting. */
const STAKEHOLDER_ADDS_PER_WINDOW = 60;
const STAKEHOLDER_ADD_WINDOW_MS = 60_000;

const ALREADY_LISTED_MESSAGE = "That email is already on the list.";

async function ownedRuleMeta(ruleId: string, userId: string) {
  return prisma.publishedRule.findFirst({
    where: { id: ruleId, userId },
    select: { id: true, title: true, summary: true, document: true },
  });
}

export const GET = apiRoute<RouteContext>(
  "rules.stakeholders.list",
  async (_request, context) => {
    if (!isDatabaseConfigured()) {
      return dbUnavailable();
    }

    const user = await getSessionUser();
    if (!user) {
      return unauthorized();
    }

    const { id: ruleId } = await context.params;
    const rule = await ownedRuleMeta(ruleId, user.id);
    if (!rule) {
      return notFound();
    }

    const rows = await prisma.ruleStakeholder.findMany({
      where: { ruleId: rule.id },
      orderBy: [{ invitedAt: "asc" }, { id: "asc" }],
      select: {
        id: true,
        email: true,
        invitedAt: true,
        acceptedAt: true,
        sendingAt: true,
      },
    });

    return NextResponse.json({
      stakeholders: rows.map((r) => ({
        id: r.id,
        email: r.email,
        invitedAt: r.invitedAt.toISOString(),
        acceptedAt: r.acceptedAt?.toISOString() ?? null,
        status: inviteStatus(r),
      })),
    });
  },
);

export const POST = apiRoute<RouteContext>(
  "rules.stakeholders.add",
  async (request: NextRequest, context, { requestId }) => {
    if (!isDatabaseConfigured()) {
      return dbUnavailable();
    }

    const user = await getSessionUser();
    if (!user) {
      return unauthorized();
    }

    const { id: ruleId } = await context.params;
    const rule = await ownedRuleMeta(ruleId, user.id);
    if (!rule) {
      return notFound();
    }

    const parsedBody = await readLimitedJson(request);
    if (parsedBody.ok === false) {
      return parsedBody.response;
    }

    const validated = postRuleStakeholderBodySchema.safeParse(parsedBody.value);
    if (!validated.success) {
      return jsonFromZodError(validated.error);
    }

    const email = validated.data.email;
    if (email === user.email.trim().toLowerCase()) {
      return errorJson(
        "validation_error",
        "You cannot invite your own account email",
        400,
      );
    }

    const existing = await prisma.ruleStakeholder.findFirst({
      where: { ruleId: rule.id, email },
    });
    if (existing && inviteStatus(existing) !== "unsent") {
      return conflict(ALREADY_LISTED_MESSAGE);
    }

    const count = await prisma.ruleStakeholder.count({
      where: {
        ruleId: rule.id,
        ...(existing ? { id: { not: existing.id } } : {}),
      },
    });
    if (count >= MAX_STAKEHOLDER_EMAILS) {
      return readerCapReached();
    }

    const rl = rateLimitHits(
      `rule-stakeholders-add:${user.id}`,
      STAKEHOLDER_ADDS_PER_WINDOW,
      STAKEHOLDER_ADD_WINDOW_MS,
    );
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
      logRouteError("rules.stakeholders.add", requestId, err, {
        phase: "getSessionPepper",
      });
      return serverMisconfigured();
    }

    if (existing) {
      const cleared = await prisma.ruleStakeholder.deleteMany({
        where: {
          id: existing.id,
          acceptedAt: null,
          sendingAt: { lt: sendingStoppedBefore() },
        },
      });
      if (cleared.count === 0) {
        return conflict(ALREADY_LISTED_MESSAGE);
      }
    }

    const origin = getPublicOrigin(request);
    const sent = await createRuleStakeholderInviteAndSendMail({
      scope: "rules.stakeholders.add",
      requestId,
      origin,
      ruleId: rule.id,
      ruleTitle: rule.title,
      summary: rule.summary,
      document: rule.document,
      email,
      invitedByUserId: user.id,
      inviterEmail: user.email,
      message: validated.data.message,
      pepper,
    });

    if (sent.ok === false) {
      if (sent.reason === "taken") {
        return conflict(ALREADY_LISTED_MESSAGE);
      }
      return errorJson(
        "mail_failed",
        "Invitations were not sent",
        502,
      );
    }

    const created = await prisma.ruleStakeholder.findFirst({
      where: { ruleId: rule.id, email },
      select: { id: true, email: true, invitedAt: true },
    });

    return NextResponse.json(
      {
        stakeholder: created && {
          id: created.id,
          email: created.email,
          invitedAt: created.invitedAt.toISOString(),
          acceptedAt: null,
          status: "pending" as const,
        },
      },
      { status: 201 },
    );
  },
);
