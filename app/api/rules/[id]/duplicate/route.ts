import { NextResponse } from "next/server";
import { prisma } from "../../../../../lib/server/db";
import { isDatabaseConfigured } from "../../../../../lib/server/env";
import {
  ACCOUNT_RULE_CAP_MESSAGE,
  capReached,
  consumeAccountNewRule,
} from "../../../../../lib/server/accountCaps";
import {
  dbUnavailable,
  forbidden,
  notFound,
  unauthorized,
} from "../../../../../lib/server/responses";
import { getSessionUser } from "../../../../../lib/server/session";
import { apiRoute } from "../../../../../lib/server/apiRoute";
import { logRouteError } from "../../../../../lib/server/requestId";
import { copyNamedUploadsForRule } from "../../../../../lib/server/uploads/copyNamedUploads";

type RouteContext = { params: Promise<{ id: string }> };

export const POST = apiRoute<RouteContext>(
  "rules.byId.duplicate",
  async (_request, context, { requestId }) => {
    if (!isDatabaseConfigured()) {
      return dbUnavailable();
    }

    const user = await getSessionUser();
    if (!user) {
      return unauthorized();
    }

    const { id } = await context.params;

    const source = await prisma.publishedRule.findUnique({
      where: { id },
    });
    if (!source) {
      return notFound();
    }
    if (source.userId !== user.id) {
      return forbidden("You do not have permission to duplicate this rule");
    }

    if (!(await consumeAccountNewRule(user.id))) {
      return capReached(ACCOUNT_RULE_CAP_MESSAGE);
    }

    const newRule = await prisma.publishedRule.create({
      data: {
        userId: user.id,
        title: `${source.title} (Copy)`,
        summary: source.summary,
        document: source.document,
      },
    });
    try {
      await copyNamedUploadsForRule({
        document: source.document,
        sourceRuleId: source.id,
        destRuleId: newRule.id,
        userId: user.id,
      });
    } catch (err) {
      try {
        await prisma.publishedRule.delete({ where: { id: newRule.id } });
      } catch (delErr) {
        logRouteError("rules.byId.duplicate", requestId, delErr, {
          phase: "rollbackDuplicateAfterCopyFailure",
        });
      }
      throw err;
    }

    return NextResponse.json({
      rule: {
        id: newRule.id,
        title: newRule.title,
        summary: newRule.summary,
        createdAt: newRule.createdAt,
        updatedAt: newRule.updatedAt,
      },
    });
  },
);
