import {
  addRuleStakeholder,
  deleteRuleStakeholder,
  fetchRuleStakeholders,
  type RuleStakeholderMutationResult,
} from "./api";
import { isInviteEmail } from "./parseInviteEmails";
import { finishTimeLimitMs, MAX_STAKEHOLDER_EMAILS } from "./stakeholderLimits";

/** A longer wait than this goes back to the person instead of a frozen button. */
const LONGEST_WAIT_MS = 5_000;
const SHORT_WAIT_ATTEMPTS = 3;

const CHECK_EVERY_MS = 2_000;
/** Nobody's invitation has settled for this long, so stop watching. */
const NO_PROGRESS_MS = 30_000;
const LOST_CHECKS = 3;

export function uniqueInviteEmails(emails: readonly unknown[] = []): string[] {
  const out = new Set<string>();
  for (const email of emails) {
    if (typeof email !== "string") continue;
    const normalized = email.trim().toLowerCase();
    if (normalized) out.add(normalized);
  }
  return [...out];
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * The answer does not say whether this person was mailed: it never came, a
 * gateway answered instead, or another press is already inviting them.
 */
export function inviteOutcomeUnknown(
  result: RuleStakeholderMutationResult,
): boolean {
  if (result.ok === true || result.mailFailed) return false;
  return result.status === 0 || result.status === 409 || result.status >= 500;
}

export type SettledInvites = {
  sent: string[];
  /** Nothing went out, so sending again is safe. */
  failed: string[];
  unknown: string[];
  /** The list could not be read, so `unknown` says nothing about the mails. */
  listLost: boolean;
};

/**
 * Watches the server's list until these invitations are sent or gone. The
 * first look waits too, since a request that lost its answer may still be
 * starting. `alreadyListed` skips that wait.
 */
export async function watchInvites(
  ruleId: string,
  emails: string[],
  { alreadyListed = false }: { alreadyListed?: boolean } = {},
): Promise<SettledInvites> {
  const sent: string[] = [];
  const failed: string[] = [];
  let unknown = emails;
  let lostChecks = 0;
  let wait = alreadyListed ? 0 : CHECK_EVERY_MS;
  const started = Date.now();
  let lastProgress = started;
  while (
    unknown.length > 0 &&
    lostChecks < LOST_CHECKS &&
    Date.now() - lastProgress < NO_PROGRESS_MS &&
    Date.now() - started < finishTimeLimitMs(emails.length)
  ) {
    await pause(wait);
    wait = CHECK_EVERY_MS;
    const rows = await fetchRuleStakeholders(ruleId);
    if (rows === null) {
      lostChecks += 1;
      continue;
    }
    lostChecks = 0;
    const statuses = new Map(
      rows.map((row) => [row.email.trim().toLowerCase(), row.status]),
    );
    const before = unknown.length;
    unknown = unknown.filter((email) => {
      const status = statuses.get(email);
      if (status === "sending") return true;
      if (status === undefined || status === "unsent") failed.push(email);
      else sent.push(email);
      return false;
    });
    if (unknown.length < before) lastProgress = Date.now();
  }
  return { sent, failed, unknown, listLost: lostChecks > 0 };
}

export type InviteSyncResult =
  | {
      ok: true;
      /** Listed addresses that still have no invitation. */
      failedEmails: string[];
      /** Not known to be sent or failed. Never shown as failed. */
      unknownEmails: string[];
      /** The connection was lost, rather than the mails being slow. */
      listLost: boolean;
      /** The server's own words when a limit stopped the rest. */
      limitMessage?: string;
    }
  | { ok: false; reason: "noAnswer" | "removalFailed" | "loggedOut" };

async function sendWaitingOutShortLimits(
  send: () => Promise<RuleStakeholderMutationResult>,
): Promise<RuleStakeholderMutationResult> {
  let result = await send();
  for (let attempt = 1; attempt < SHORT_WAIT_ATTEMPTS; attempt += 1) {
    if (result.ok === true || result.status !== 429) return result;
    const wait = result.retryAfterMs;
    if (wait === undefined || wait > LONGEST_WAIT_MS) return result;
    await pause(wait);
    result = await send();
  }
  return result;
}

/**
 * Bring a saved Rule's invitations in line with the list on the page. The
 * server's rows decide who is already invited, so pressing the button again
 * never mails the same person twice.
 */
export async function syncRuleInvites({
  ruleId,
  removed,
  listed,
  message,
}: {
  ruleId: string;
  /** Tried earlier in this draft; their rows go before anyone is invited. */
  removed: string[];
  /** Everyone to invite now; empty when finishing without inviting. */
  listed: string[];
  message?: string;
}): Promise<InviteSyncResult> {
  if (removed.length === 0 && listed.length === 0) {
    return { ok: true, failedEmails: [], unknownEmails: [], listLost: false };
  }
  const rows = await fetchRuleStakeholders(ruleId);
  if (rows === null) return { ok: false, reason: "noAnswer" };
  const byEmail = new Map(
    rows.map((row) => [row.email.trim().toLowerCase(), row]),
  );

  for (const email of removed) {
    const row = byEmail.get(email);
    if (!row) continue;
    const result = await deleteRuleStakeholder(ruleId, row.id);
    if (result.ok === false && result.status !== 404) {
      if (result.status === 401) return { ok: false, reason: "loggedOut" };
      return {
        ok: false,
        reason: result.status === 0 ? "noAnswer" : "removalFailed",
      };
    }
    byEmail.delete(email);
  }

  const failedEmails: string[] = [];
  const unsettled: string[] = [];
  let invitedCount = byEmail.size;
  let stopped = false;
  let limitMessage: string | undefined;
  for (const email of listed) {
    const status = byEmail.get(email)?.status;
    if (status === "sending") unsettled.push(email);
    if (status !== undefined && status !== "unsent") continue;
    // Asked with a full Rule, the server's refusal would read as the limit.
    if (stopped || !isInviteEmail(email)) {
      failedEmails.push(email);
      continue;
    }
    const result = await sendWaitingOutShortLimits(() =>
      addRuleStakeholder(ruleId, email, message),
    );
    if (result.ok === true) {
      if (status === undefined) invitedCount += 1;
      continue;
    }
    if (result.status === 401) return { ok: false, reason: "loggedOut" };
    if (inviteOutcomeUnknown(result)) {
      unsettled.push(email);
      if (status === undefined) invitedCount += 1;
      stopped = result.status === 0;
      continue;
    }
    failedEmails.push(email);
    const readersFull =
      result.status === 400 && invitedCount >= MAX_STAKEHOLDER_EMAILS;
    if (
      readersFull ||
      (result.status === 429 && result.retryAfterMs === undefined)
    ) {
      limitMessage = result.error;
    }
    stopped = limitMessage !== undefined || result.status === 429;
  }

  const settled = await watchInvites(ruleId, unsettled);
  const notSent = new Set([...failedEmails, ...settled.failed]);
  return {
    ok: true,
    failedEmails: listed.filter((email) => notSent.has(email)),
    unknownEmails: settled.unknown,
    listLost: settled.listLost,
    ...(limitMessage ? { limitMessage } : {}),
  };
}
