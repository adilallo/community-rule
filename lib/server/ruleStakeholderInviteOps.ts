import { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { hashSessionToken, newSessionToken } from "./hash";
import { sendFirstInvite, whileMarkedSending } from "./inviteSending";
import { sendingStoppedBefore } from "./inviteSendingTime";
import { changeOwnInvitations } from "./ruleLock";
import { STAKEHOLDER_INVITE_TTL_MS } from "./ruleStakeholders";

export function stakeholderInviteVerifyUrl(origin: string, token: string): string {
  return `${origin}/api/invites/rule-stakeholder/verify?token=${encodeURIComponent(token)}`;
}

/**
 * Creates a {@link RuleStakeholder} row and sends the invite email. On mail
 * failure the row is gone again. `taken` means another request added the same
 * person first, `ruleGone` that the Rule was deleted in the meantime.
 * `replacesUnsentId` is an earlier row of this person whose mail never left.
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
  replacesUnsentId?: string;
  invitedByUserId: string;
  inviterEmail: string;
  message?: string;
  pepper: string;
}): Promise<
  { ok: true } | { ok: false; reason: "mail_failed" | "taken" | "ruleGone" }
> {
  const token = newSessionToken();
  const tokenHash = hashSessionToken(token, opts.pepper);
  const expiresAt = new Date(Date.now() + STAKEHOLDER_INVITE_TTL_MS);

  let added: { id: string } | "taken" | null;
  try {
    added = await changeOwnInvitations(
      prisma,
      { ruleId: opts.ruleId, ownerId: opts.invitedByUserId },
      async (tx) => {
        if (opts.replacesUnsentId) {
          const cleared = await tx.ruleStakeholder.deleteMany({
            where: {
              id: opts.replacesUnsentId,
              userId: null,
              acceptedAt: null,
              sendingAt: { lt: sendingStoppedBefore() },
            },
          });
          if (cleared.count === 0) return "taken" as const;
        }
        return tx.ruleStakeholder.create({
          data: {
            ruleId: opts.ruleId,
            email: opts.email,
            invitedByUserId: opts.invitedByUserId,
            inviteTokenHash: tokenHash,
            inviteExpiresAt: expiresAt,
            sendingAt: new Date(),
          },
          select: { id: true },
        });
      },
    );
  } catch (err) {
    if (
      err instanceof Prisma.PrismaClientKnownRequestError &&
      err.code === "P2002"
    ) {
      return { ok: false, reason: "taken" };
    }
    throw err;
  }

  if (!added) return { ok: false, reason: "ruleGone" };
  if (added === "taken") return { ok: false, reason: "taken" };
  const { id } = added;

  const outcome = await whileMarkedSending(opts.ruleId, new Set([id]), () =>
    sendFirstInvite({
      id,
      ruleId: opts.ruleId,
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
  if (outcome === "ruleDeleted") return { ok: false, reason: "ruleGone" };
  return outcome === "failed"
    ? { ok: false, reason: "mail_failed" }
    : { ok: true };
}
