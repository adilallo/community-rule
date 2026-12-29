import { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { hashSessionToken, newSessionToken } from "./hash";
import { sendFirstInvite, whileMarkedSending } from "./inviteSending";
import { STAKEHOLDER_INVITE_TTL_MS } from "./ruleStakeholders";

export function stakeholderInviteVerifyUrl(origin: string, token: string): string {
  return `${origin}/api/invites/rule-stakeholder/verify?token=${encodeURIComponent(token)}`;
}

/**
 * Creates a {@link RuleStakeholder} row and sends the invite email. On mail
 * failure the row is gone again. `taken` means another request added the same
 * person first.
 */
export async function createRuleStakeholderInviteAndSendMail(opts: {
  scope: string;
  requestId: string;
  origin: string;
  ruleId: string;
  ruleTitle: string;
  summary?: string | null;
  document?: unknown;
  email: string;
  invitedByUserId: string;
  inviterEmail: string;
  message?: string;
  pepper: string;
}): Promise<{ ok: true } | { ok: false; reason: "mail_failed" | "taken" }> {
  const token = newSessionToken();
  const tokenHash = hashSessionToken(token, opts.pepper);
  const expiresAt = new Date(Date.now() + STAKEHOLDER_INVITE_TTL_MS);

  let id: string;
  try {
    const row = await prisma.ruleStakeholder.create({
      data: {
        ruleId: opts.ruleId,
        email: opts.email,
        invitedByUserId: opts.invitedByUserId,
        inviteTokenHash: tokenHash,
        inviteExpiresAt: expiresAt,
        sendingAt: new Date(),
      },
    });
    id = row.id;
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return { ok: false, reason: "taken" };
    }
    throw err;
  }

  const outcome = await whileMarkedSending(new Set([id]), () =>
    sendFirstInvite({
      id,
      mail: {
        to: opts.email,
        verifyUrl: stakeholderInviteVerifyUrl(opts.origin, token),
        origin: opts.origin,
        communityName: opts.ruleTitle,
        inviterEmail: opts.inviterEmail,
        message: opts.message,
        summary: opts.summary,
        document: opts.document,
      },
      scope: opts.scope,
      requestId: opts.requestId,
    }),
  );
  return outcome === "failed"
    ? { ok: false, reason: "mail_failed" }
    : { ok: true };
}
