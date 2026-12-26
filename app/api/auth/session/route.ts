import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "../../../../lib/server/env";
import { dbUnavailable } from "../../../../lib/server/responses";
import { listGuestRulesByClaimHashes } from "../../../../lib/server/guestRuleClaim";
import { getInviteSession, getSession } from "../../../../lib/server/session";
import { apiRoute } from "../../../../lib/server/apiRoute";

export const GET = apiRoute("auth.session", async () => {
  if (!isDatabaseConfigured()) {
    return dbUnavailable();
  }

  const session = await getSession();
  if (!session) {
    const invited = await getInviteSession();
    if (!invited) return NextResponse.json({ user: null });
    // The login form fills in the address the invitation went to.
    return NextResponse.json(
      { user: null, invitedEmail: invited.user.email },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const pendingGuestRules = await listGuestRulesByClaimHashes(
    session.pendingGuestClaimHashes,
  );

  return NextResponse.json({
    user: { id: session.user.id, email: session.user.email },
    pendingGuestRules,
  });
});
