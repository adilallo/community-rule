import { NextRequest, NextResponse } from "next/server";
import { deleteAccount } from "../../../../lib/server/accountDeletion";
import { prisma } from "../../../../lib/server/db";
import { isDatabaseConfigured } from "../../../../lib/server/env";
import { getPublicOrigin } from "../../../../lib/server/publicOrigin";
import { logRouteError } from "../../../../lib/server/requestId";
import {
  dbUnavailable,
  internalError,
  unauthorized,
} from "../../../../lib/server/responses";
import { clearGuestRuleClaimCookie } from "../../../../lib/server/guestRuleClaim";
import { clearSessionCookie, getSession } from "../../../../lib/server/session";
import { refuseOtherAccount } from "../../../../lib/server/shownAccount";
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
  const user = session.user;

  const otherAccount = refuseOtherAccount(request, user.id);
  if (otherAccount) return otherAccount;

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
