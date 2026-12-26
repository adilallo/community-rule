import { prisma } from "./db";
import { sendRuleStakeholderInviteEmail } from "./mail";
import { logRouteError } from "./requestId";
import { countFirstInvite } from "./weeklyCounts";

const SENDING_REFRESH_MS = 15_000;
/** Several refreshes missed: the server that was sending is gone. */
const SENDING_STALE_MS = 60_000;
const CLEAR_ATTEMPTS = 3;

export type InviteStatus = "accepted" | "pending" | "sending" | "unsent";

/** A `sendingAt` before this belongs to a send that will never finish. */
export function sendingStoppedBefore(): Date {
  return new Date(Date.now() - SENDING_STALE_MS);
}

export function inviteStatus(row: {
  acceptedAt: Date | null;
  sendingAt: Date | null;
}): InviteStatus {
  if (row.acceptedAt) return "accepted";
  if (!row.sendingAt) return "pending";
  return row.sendingAt < sendingStoppedBefore() ? "unsent" : "sending";
}

/** Keeps the rows from looking abandoned while their mails wait their turn. */
export async function whileMarkedSending<T>(
  waitingIds: ReadonlySet<string>,
  work: () => Promise<T>,
): Promise<T> {
  const timer = setInterval(() => {
    void prisma.ruleStakeholder
      .updateMany({
        where: { id: { in: [...waitingIds] }, sendingAt: { not: null } },
        data: { sendingAt: new Date() },
      })
      // The next refresh comes well before the rows look abandoned.
      .catch(() => {});
  }, SENDING_REFRESH_MS);
  try {
    return await work();
  } finally {
    clearInterval(timer);
  }
}

/**
 * Mails a row that is marked as sending. `removed` means the owner took the
 * person off the list while the mail was waiting, so nothing went out.
 */
export async function sendMarkedInvite(opts: {
  id: string;
  mail: Parameters<typeof sendRuleStakeholderInviteEmail>[0];
  scope: string;
  requestId: string;
}): Promise<"sent" | "failed" | "removed"> {
  const marked = { id: opts.id, sendingAt: { not: null } };
  try {
    const claimed = await prisma.ruleStakeholder.updateMany({
      where: marked,
      data: { sendingAt: new Date() },
    });
    if (claimed.count === 0) return "removed";
    await sendRuleStakeholderInviteEmail(opts.mail);
  } catch (err) {
    logRouteError(opts.scope, opts.requestId, err, {
      phase: "sendRuleStakeholderInviteEmail",
    });
    return "failed";
  }
  void countFirstInvite(opts.id);

  let lastError: unknown;
  for (let attempt = 0; attempt < CLEAR_ATTEMPTS; attempt += 1) {
    try {
      await prisma.ruleStakeholder.updateMany({
        where: marked,
        data: { sendingAt: null },
      });
      return "sent";
    } catch (err) {
      lastError = err;
    }
  }
  logRouteError(opts.scope, opts.requestId, lastError, {
    phase: "clearSendingMark",
  });
  return "sent";
}

/**
 * {@link sendMarkedInvite} for a person's first invitation. A mail that failed
 * takes its row along: left behind, it would hide the failure from the next
 * Send, which skips everyone who has one.
 */
export async function sendFirstInvite(
  opts: Parameters<typeof sendMarkedInvite>[0],
): Promise<"sent" | "failed" | "removed"> {
  const outcome = await sendMarkedInvite(opts);
  if (outcome === "failed") {
    try {
      await prisma.ruleStakeholder.deleteMany({
        where: { id: opts.id, sendingAt: { not: null } },
      });
    } catch (err) {
      logRouteError(opts.scope, opts.requestId, err, {
        phase: "removeUnsentInvite",
      });
    }
  }
  return outcome;
}
