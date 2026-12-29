import { NextRequest, NextResponse } from "next/server";
import { deleteAccount } from "../../../../lib/server/accountDeletion";
import { prisma } from "../../../../lib/server/db";
import { isDatabaseConfigured } from "../../../../lib/server/env";
import { getPublicOrigin } from "../../../../lib/server/publicOrigin";
import { logRouteError } from "../../../../lib/server/requestId";
import {
  conflict,
  dbUnavailable,
  internalError,
  unauthorized,
} from "../../../../lib/server/responses";
import { clearGuestRuleClaimCookie } from "../../../../lib/server/guestRuleClaim";
import { clearSessionCookie, getSession } from "../../../../lib/server/session";
import { apiRoute } from "../../../../lib/server/apiRoute";
import { deleteAccountBodySchema } from "../../../../lib/server/validation/createFlowSchemas";
import { readLimitedJson } from "../../../../lib/server/validation/requestBody";

const SCOPE = "user.me.delete";

/**
 * Delete the signed-in user and associated data. See {@link deleteAccount}.
 * The body names the account the page shows. Unless that is this login's own,
 * nothing is deleted.
 */
export const DELETE = apiRoute(SCOPE, async (request: NextRequest, _ctx, { requestId }) => {
  if (!isDatabaseConfigured()) {
    return dbUnavailable();
  }

  const session = await getSession();
  if (!session) {
    return unauthorized();
  }
  const user = session.user;

  const body = await readLimitedJson(request);
  const named = body.ok ? deleteAccountBodySchema.safeParse(body.value) : null;
  if (named?.data?.userId !== user.id) {
    return conflict("This is not the account that is logged in");
  }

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
