import { NextRequest, NextResponse } from "next/server";
import { prisma } from "../../../../../../lib/server/db";
import { isDatabaseConfigured } from "../../../../../../lib/server/env";
import { apiRoute } from "../../../../../../lib/server/apiRoute";
import {
  dbUnavailable,
  notFound,
  unauthorized,
} from "../../../../../../lib/server/responses";
import {
  RULE_READER_SELECT,
  refuseRuleRequest,
} from "../../../../../../lib/server/ruleAccess";
import { getSessionUser } from "../../../../../../lib/server/session";

type RouteContext = { params: Promise<{ id: string; stakeholderId: string }> };

export const DELETE = apiRoute<RouteContext>(
  "rules.stakeholders.delete",
  async (_request: NextRequest, context) => {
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
        rule: { select: RULE_READER_SELECT },
      },
    });

    if (!row) {
      return notFound();
    }
    if (row.rule.userId !== user.id) {
      return refuseRuleRequest(row.rule, user);
    }

    // Apart, a failure in between would leave mailed export links working with
    // no reader row left to retry the removal on.
    await prisma.$transaction([
      prisma.ruleStakeholder.delete({ where: { id: row.id } }),
      prisma.publishedRule.update({
        where: { id: ruleId },
        data: { exportTokenVersion: { increment: 1 } },
      }),
    ]);

    return NextResponse.json({ ok: true });
  },
);
