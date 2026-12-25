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

  // First, so a database failure below still leaves neither cookie in the browser.
  await clearGuestRuleClaimCookie();
  await destroySessionFromRequest();
  return NextResponse.json({ ok: true });
});
