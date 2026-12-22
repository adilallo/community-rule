import { NextRequest, NextResponse } from "next/server";
import { apiRoute } from "../../../../lib/server/apiRoute";
import { prisma } from "../../../../lib/server/db";
import {
  getOpsPruneToken,
  getRuleAdminEmails,
  isDatabaseConfigured,
} from "../../../../lib/server/env";
import {
  dbUnavailable,
  notFound,
  unauthorized,
} from "../../../../lib/server/responses";
import { bearerTokenMatches } from "../../../../lib/server/hash";
import { isRuleAdminEmail } from "../../../../lib/server/ruleAdmins";
import { aggregateRuleLaunchCounts } from "../../../../lib/server/ruleLaunchCounts";
import { getSessionUser } from "../../../../lib/server/session";

export const GET = apiRoute("ops.ruleCounts", async (request: NextRequest) => {
  if (getRuleAdminEmails().length === 0 && !getOpsPruneToken()) {
    return notFound();
  }
  if (!isDatabaseConfigured()) return dbUnavailable();

  const opsToken = getOpsPruneToken();
  const bearerOk = Boolean(opsToken) &&
    bearerTokenMatches(request.headers.get("authorization"), opsToken ?? "");
  if (!bearerOk) {
    const user = await getSessionUser();
    if (!user || !isRuleAdminEmail(user.email)) return unauthorized();
  }

  const rows = await prisma.publishedRule.findMany({
    select: { orgType: true, communityLocation: true },
  });
  const counts = aggregateRuleLaunchCounts(
    rows.map((row) => ({
      orgType: row.orgType,
      place: row.communityLocation,
    })),
  );
  return NextResponse.json(counts);
});
