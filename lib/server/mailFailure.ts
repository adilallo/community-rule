/** How far a mail got. The error does not say. */
export type MailStep = "sending" | "handedOver";

/**
 * - `refused`: the mail server will not take this address.
 * - `notNow`: it does not take this address now, for example a full mailbox.
 * - `unclear`: this one mail failed, for another reason that may pass.
 * - `unanswered`: the server may have the message and did not say yes or no, so
 *   it may have arrived.
 * - `down`: no mail can go out now.
 */
export type MailFailure =
  | "refused"
  | "notNow"
  | "unclear"
  | "unanswered"
  | "down";

type MailError = {
  code?: string;
  command?: string;
  message?: string;
  responseCode?: number;
  response?: string;
  syscall?: string;
};

/** No such mailbox, not here, or a name the server does not allow. */
const REFUSED_REPLIES = new Set([550, 551, 553]);
/** The address does not exist (5.1.x) or its mailbox is closed (5.2.1). */
const REFUSED_STATUS = /^(5\.1\.\d+|5\.2\.1)$/;

/** A line that went silent or was cut, which reads the same at every step. */
function saysNoStep({ code, message, syscall }: MailError): boolean {
  if (code === "ETIMEDOUT") return message === "Timeout";
  return (
    code === "ECONNECTION" || (code === "ESOCKET" && syscall !== "connect")
  );
}

/**
 * Only an answer about the address itself counts as `refused`. A full mailbox,
 * a spam or policy block, a wrong sender and anything unknown do not: those
 * say nothing about the person, and somebody would miss their mail for it.
 *
 * `step` is `null` when the mail library named none. Nothing went out then,
 * unless the error itself leaves that open.
 */
export function mailFailure(err: unknown, step: MailStep | null): MailFailure {
  const error = (err ?? {}) as MailError;
  const { code, command, responseCode, response } = error;
  if (step === "handedOver") return responseCode ? "unclear" : "unanswered";
  if (code === "EENVELOPE" && command === "RCPT TO" && responseCode) {
    const status = /^\d{3}[ -](\d\.\d+\.\d+)\b/.exec(response ?? "")?.[1];
    return REFUSED_REPLIES.has(responseCode) &&
      (!status || REFUSED_STATUS.test(status))
      ? "refused"
      : "notNow";
  }
  if (step === "sending" || code === "EENVELOPE" || code === "EMESSAGE") {
    return "unclear";
  }
  return saysNoStep(error) ? "unanswered" : "down";
}
