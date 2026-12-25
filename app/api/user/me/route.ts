import { NextRequest, NextResponse } from "next/server";
import { deleteAccount } from "../../../../lib/server/accountDeletion";
import { prisma } from "../../../../lib/server/db";
import { isDatabaseConfigured } from "../../../../lib/server/env";
import { getPublicOrigin } from "../../../../lib/server/publicOrigin";
import { logRouteError } from "../../../../lib/server/requestId";
import {
  dbUnavailable,
  forbidden,
  internalError,
  unauthorized,
} from "../../../../lib/server/responses";
import { clearGuestRuleClaimCookie } from "../../../../lib/server/guestRuleClaim";
import { clearSessionCookie, getSession } from "../../../../lib/server/session";
import { apiRoute } from "../../../../lib/server/apiRoute";

const SCOPE = "user.me.delete";

/** Delete the signed-in user and associated data. See {@link deleteAccount}. */
export const DELETE = apiRoute(SCOPE, async (request: NextRequest, _ctx, { requestId }) => {
  if (!isDatabaseConfigured()) {
    return dbUnavailable();
  }

  const session = await getSession();
  if (!session) {
    return unauthorized();
  }
  if (session.kind === "invite") {
    return forbidden(
      "Use a login link sent to your current email to delete this account.",
    );
  }
  const user = session.user;

  try {
    await deleteAccount(prisma, {
      userId: user.id,
      origin: getPublicOrigin(request),
    });
  } catch (err) {
    logRouteError(SCOPE, requestId, err);
    return internalError("Failed to delete account");
  }

  await clearSessionCookie();
  await clearGuestRuleClaimCookie();

  return NextResponse.json({ ok: true });
});
