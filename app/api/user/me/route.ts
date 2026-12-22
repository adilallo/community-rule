import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/server/db";
import { isDatabaseConfigured } from "../../../../lib/server/env";
import {
  dbUnavailable,
  forbidden,
  internalError,
  unauthorized,
} from "../../../../lib/server/responses";
import { clearGuestRuleClaimCookie } from "../../../../lib/server/guestRuleClaim";
import { clearSessionCookie, getSession } from "../../../../lib/server/session";
import { apiRoute } from "../../../../lib/server/apiRoute";
import { deleteUploadsForUser } from "../../../../lib/server/uploads/deleteUploadedFiles";

/**
 * Delete the signed-in user and associated data.
 *
 * Prisma `User` deletion cascades `Session`, `RuleDraft`, and `PublishedRule`
 * (and uploads linked to those rows). Disk files are removed first.
 */
export const DELETE = apiRoute("user.me.delete", async () => {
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
    await deleteUploadsForUser(user.id);
    await prisma.user.delete({ where: { id: user.id } });
  } catch {
    return internalError("Failed to delete account");
  }

  await clearSessionCookie();
  await clearGuestRuleClaimCookie();

  return NextResponse.json({ ok: true });
});
