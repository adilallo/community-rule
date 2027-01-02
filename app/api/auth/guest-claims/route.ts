import { NextRequest, NextResponse } from "next/server";
import { apiRoute } from "../../../../lib/server/apiRoute";
import { isDatabaseConfigured } from "../../../../lib/server/env";
import {
  claimGuestRules,
  findGuestRules,
  listGuestRulesByClaimHashes,
  PENDING_GUEST_RULES_MAX,
  readGuestClaimHashesFromCookie,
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
  /** The Rules the page showed. Others stay on the list. */
  ruleIds: z
    .array(z.string().min(1).max(64))
    .min(1)
    .max(PENDING_GUEST_RULES_MAX),
});

const claimHashesOf = (rules: { claimTokenHash: string | null }[]) =>
  rules.flatMap((rule) => rule.claimTokenHash ?? []);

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

    const { action, ruleIds } = parsed.data;
    const pending = session.pendingGuestClaimHashes;
    const claimed =
      action === "attach"
        ? await claimGuestRules(session.user.id, pending, ruleIds)
        : 0;
    const notShown = (await findGuestRules(pending)).filter(
      (rule) => !ruleIds.includes(rule.id),
    );
    await setPendingGuestClaimHashes(
      session.tokenHash,
      claimHashesOf(notShown),
    );
    return NextResponse.json({ ok: true, claimed });
  },
);

/** Lists the finished Rules of this browser, and offers them again to a login. */
export const PUT = apiRoute(
  "auth.guestClaims.put",
  async (request: NextRequest) => {
    if (!isDatabaseConfigured()) return dbUnavailable();
    const session = await getSession();
    const refused =
      session && refuseUnlessShownAccount(request, session.user.id);
    if (refused) return refused;

    const found = await findGuestRules(await readGuestClaimHashesFromCookie());
    if (session && found.length > 0) {
      await setPendingGuestClaimHashes(session.tokenHash, [
        ...new Set([
          ...session.pendingGuestClaimHashes,
          ...claimHashesOf(found),
        ]),
      ]);
    }
    return NextResponse.json(
      { rules: found.map(({ id, title }) => ({ id, title })) },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  },
);
