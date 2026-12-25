/**
 * - `refused`: the mail server will not take this address.
 * - `unclear`: this one mail failed, for a reason that may pass.
 * - `down`: no mail can go out now.
 */
export type MailFailure = "refused" | "unclear" | "down";

/** No such mailbox, not here, or a name the server does not allow. */
const REFUSED_REPLIES = new Set([550, 551, 553]);
/** The address does not exist (5.1.x) or its mailbox is closed (5.2.1). */
const REFUSED_STATUS = /^(5\.1\.\d+|5\.2\.1)$/;

/**
 * Only an answer about the address itself counts as `refused`. A full mailbox,
 * a spam or policy block, a wrong sender and anything unknown do not: those
 * say nothing about the person, and somebody would miss their mail for it.
 */
export function mailFailure(err: unknown): MailFailure {
  if (!(err instanceof Error)) return "down";
  const { code, command, responseCode, response } = err as Error & {
    code?: string;
    command?: string;
    responseCode?: number;
    response?: string;
  };
  if (code !== "EENVELOPE" && code !== "EMESSAGE") return "down";
  if (code !== "EENVELOPE" || command !== "RCPT TO") return "unclear";
  if (!responseCode || !REFUSED_REPLIES.has(responseCode)) return "unclear";
  const status = /^\d{3}[ -](\d\.\d+\.\d+)\b/.exec(response ?? "")?.[1];
  return !status || REFUSED_STATUS.test(status) ? "refused" : "unclear";
}
