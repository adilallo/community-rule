import {
  addRuleStakeholder,
  deleteRuleStakeholder,
  fetchRuleStakeholders,
  resendRuleStakeholderInvite,
  type RuleStakeholderMutationResult,
} from "./api";
import { MAX_STAKEHOLDER_EMAILS } from "./stakeholderLimits";

/** A longer wait than this goes back to the person instead of a frozen button. */
const LONGEST_WAIT_MS = 5_000;
const SHORT_WAIT_ATTEMPTS = 3;

export function uniqueInviteEmails(emails: readonly unknown[] = []): string[] {
  const out = new Set<string>();
  for (const email of emails) {
    if (typeof email !== "string") continue;
    const normalized = email.trim().toLowerCase();
    if (normalized) out.add(normalized);
  }
  return [...out];
}

export type InviteSyncResult =
  | {
      ok: true;
      /** Listed addresses that still have no invitation. */
      failedEmails: string[];
      /** The server's own words when a limit stopped the rest. */
      limitMessage?: string;
    }
  | { ok: false; reason: "listUnavailable" | "removalFailed" | "loggedOut" };

async function sendWaitingOutShortLimits(
  send: () => Promise<RuleStakeholderMutationResult>,
): Promise<RuleStakeholderMutationResult> {
  let result = await send();
  for (let attempt = 1; attempt < SHORT_WAIT_ATTEMPTS; attempt += 1) {
    if (result.ok === true || result.status !== 429) return result;
    const wait = result.retryAfterMs;
    if (wait === undefined || wait > LONGEST_WAIT_MS) return result;
    await new Promise((resolve) => setTimeout(resolve, wait));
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
  failed,
}: {
  ruleId: string;
  /** Tried earlier in this draft and no longer on the page. */
  removed: string[];
  /** Everyone to invite now; empty when finishing without inviting. */
  listed: string[];
  /** Known not to have been mailed, even if the server still holds a row. */
  failed: string[];
}): Promise<InviteSyncResult> {
  if (removed.length === 0 && listed.length === 0) {
    return { ok: true, failedEmails: [] };
  }
  const rows = await fetchRuleStakeholders(ruleId);
  if (rows === null) return { ok: false, reason: "listUnavailable" };
  const byEmail = new Map(
    rows.map((row) => [row.email.trim().toLowerCase(), row]),
  );

  for (const email of removed) {
    const row = byEmail.get(email);
    if (!row) continue;
    const result = await deleteRuleStakeholder(ruleId, row.id);
    if (result.ok === false && result.status !== 404) {
      return {
        ok: false,
        reason: result.status === 401 ? "loggedOut" : "removalFailed",
      };
    }
    byEmail.delete(email);
  }

  const failedEmails: string[] = [];
  let invitedCount = byEmail.size;
  let stopped = false;
  let limitMessage: string | undefined;
  for (const email of listed) {
    const row = byEmail.get(email);
    const needsResend = row?.status === "pending" && failed.includes(email);
    if (row && !needsResend) continue;
    if (stopped) {
      failedEmails.push(email);
      continue;
    }
    const result = await sendWaitingOutShortLimits(() =>
      row
        ? resendRuleStakeholderInvite(ruleId, row.id)
        : addRuleStakeholder(ruleId, email),
    );
    // 409: an earlier press that lost its answer already invited them.
    if (result.ok === true || result.status === 409) {
      if (!row) invitedCount += 1;
      continue;
    }
    if (result.status === 401) return { ok: false, reason: "loggedOut" };
    failedEmails.push(email);
    const readersFull =
      result.status === 400 && invitedCount >= MAX_STAKEHOLDER_EMAILS;
    if (
      readersFull ||
      (result.status === 429 && result.retryAfterMs === undefined)
    ) {
      limitMessage = result.error;
    }
    // Resending has its own one-a-minute wait per person, so it stops nobody else.
    stopped =
      limitMessage !== undefined ||
      result.status === 0 ||
      (result.status === 429 && !row);
  }
  return {
    ok: true,
    failedEmails,
    ...(limitMessage ? { limitMessage } : {}),
  };
}
