import { NextResponse } from "next/server";
import { apiRoute } from "../../../../lib/server/apiRoute";
import { dbUnavailable } from "../../../../lib/server/responses";
import { findRuleInThisBrowser } from "../../../../lib/server/ruleInThisBrowser";

export const GET = apiRoute("rules.inThisBrowser", async () => {
  const rule = await findRuleInThisBrowser();
  if (rule === undefined) return dbUnavailable();
  return NextResponse.json(
    { ruleId: rule?.id ?? null },
    { headers: { "Cache-Control": "private, no-store" } },
  );
});
