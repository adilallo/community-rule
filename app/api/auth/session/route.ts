import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "../../../../lib/server/env";
import { dbUnavailable } from "../../../../lib/server/responses";
import { listGuestRulesByClaimHashes } from "../../../../lib/server/guestRuleClaim";
import { getSession } from "../../../../lib/server/session";
import { apiRoute } from "../../../../lib/server/apiRoute";

export const GET = apiRoute("auth.session", async () => {
  if (!isDatabaseConfigured()) {
    return dbUnavailable();
  }

  const session = await getSession();
  if (!session) {
    return NextResponse.json({ user: null });
  }

  const pendingGuestRules = await listGuestRulesByClaimHashes(
    session.pendingGuestClaimHashes,
  );

  return NextResponse.json({
    user: { id: session.user.id, email: session.user.email },
    sessionKind: session.kind,
    pendingGuestRules,
  });
});
