import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "../../../../lib/server/env";
import { dbUnavailable } from "../../../../lib/server/responses";
import { clearGuestRuleClaimCookie } from "../../../../lib/server/guestRuleClaim";
import { destroySessionFromRequest } from "../../../../lib/server/session";
import { apiRoute } from "../../../../lib/server/apiRoute";

export const POST = apiRoute("auth.logout", async () => {
  if (!isDatabaseConfigured()) {
    return dbUnavailable();
  }

  await destroySessionFromRequest();
  await clearGuestRuleClaimCookie();
  return NextResponse.json({ ok: true });
});
