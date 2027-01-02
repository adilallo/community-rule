import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "../../../../lib/server/env";
import { dbUnavailable } from "../../../../lib/server/responses";
import { clearGuestRuleClaimCookie } from "../../../../lib/server/guestRuleClaim";
import {
  clearSessionCookie,
  destroySessionFromRequest,
  getSession,
} from "../../../../lib/server/session";
import { refuseOtherAccount } from "../../../../lib/server/shownAccount";
import { apiRoute } from "../../../../lib/server/apiRoute";
import { SHOWN_ACCOUNT_HEADER } from "../../../../lib/shownAccountHeader";

export const POST = apiRoute("auth.logout", async (request) => {
  if (!isDatabaseConfigured()) {
    return dbUnavailable();
  }

  const namesAccount = Boolean(request.headers.get(SHOWN_ACCOUNT_HEADER));
  let session: Awaited<ReturnType<typeof getSession>>;
  try {
    session = await getSession();
  } catch (err) {
    // Log out must leave neither cookie in the browser, also without a database.
    await clearGuestRuleClaimCookie();
    await clearSessionCookie();
    throw err;
  }
  const refused =
    namesAccount && session && refuseOtherAccount(request, session.user.id);
  if (refused) return refused;

  // First, so a database failure below still leaves neither cookie in the browser.
  if (namesAccount || session) await clearGuestRuleClaimCookie();
  await destroySessionFromRequest();
  return NextResponse.json({ ok: true });
});
