import { NextRequest, NextResponse } from "next/server";
import { apiRoute } from "../../../../lib/server/apiRoute";
import { isDatabaseConfigured } from "../../../../lib/server/env";
import {
  claimGuestRulesByHashes,
  listGuestRulesByClaimHashes,
} from "../../../../lib/server/guestRuleClaim";
import { readLimitedJson } from "../../../../lib/server/validation/requestBody";
import { dbUnavailable, unauthorized } from "../../../../lib/server/responses";
import {
  getSession,
  setPendingGuestClaimHashes,
} from "../../../../lib/server/session";
import { refuseUnlessShownAccount } from "../../../../lib/server/shownAccount";
import { jsonFromZodError } from "../../../../lib/server/validation/zodHttp";
import { z } from "zod";

const guestClaimActionSchema = z.object({
  action: z.enum(["attach", "decline"]),
});

export const GET = apiRoute("auth.guestClaims.get", async () => {
  if (!isDatabaseConfigured()) return dbUnavailable();
  const session = await getSession();
  if (!session) return unauthorized();
  const pendingGuestRules = await listGuestRulesByClaimHashes(
    session.pendingGuestClaimHashes,
  );
  return NextResponse.json({ pendingGuestRules });
});

export const POST = apiRoute(
  "auth.guestClaims.post",
  async (request: NextRequest) => {
    if (!isDatabaseConfigured()) return dbUnavailable();
    const session = await getSession();
    if (!session) return unauthorized();
    const refused = refuseUnlessShownAccount(request, session.user.id);
    if (refused) return refused;

    const limited = await readLimitedJson(request);
    if (limited.ok === false) return limited.response;
    const parsed = guestClaimActionSchema.safeParse(limited.value);
    if (!parsed.success) return jsonFromZodError(parsed.error);

    if (parsed.data.action === "decline") {
      await setPendingGuestClaimHashes(session.tokenHash, []);
      return NextResponse.json({ ok: true, claimed: 0 });
    }

    const claimed = await claimGuestRulesByHashes(
      session.user.id,
      session.pendingGuestClaimHashes,
    );
    await setPendingGuestClaimHashes(session.tokenHash, []);
    return NextResponse.json({ ok: true, claimed });
  },
);
