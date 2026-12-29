import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "../../../../lib/server/env";
import {
  dbUnavailable,
  internalError,
  unauthorized,
} from "../../../../lib/server/responses";
import { clearGuestRuleClaimCookie } from "../../../../lib/server/guestRuleClaim";
import { clearSessionCookie, getSession } from "../../../../lib/server/session";
import { apiRoute } from "../../../../lib/server/apiRoute";
import { deleteAccountWithFiles } from "../../../../lib/server/uploads/deleteWithFiles";

/** Delete the signed-in user with their sessions, draft, Rules and files. */
export const DELETE = apiRoute("user.me.delete", async () => {
  if (!isDatabaseConfigured()) {
    return dbUnavailable();
  }

  const session = await getSession();
  if (!session) {
    return unauthorized();
  }
  const user = session.user;

  try {
    await deleteAccountWithFiles(user.id);
  } catch {
    return internalError("Failed to delete account");
  }

  await clearSessionCookie();
  await clearGuestRuleClaimCookie();

  return NextResponse.json({ ok: true });
});
