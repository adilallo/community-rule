import { NextRequest, NextResponse } from "next/server";
import { apiRoute } from "../../../../lib/server/apiRoute";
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
import { loadRuleLaunchCounts } from "../../../../lib/server/ruleLaunchCounts";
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

  return NextResponse.json(await loadRuleLaunchCounts());
});
