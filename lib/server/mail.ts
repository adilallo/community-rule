import { Readable } from "node:stream";
import nodemailer from "nodemailer";
import SMTPTransport from "nodemailer/lib/smtp-transport";
import { logger } from "../logger";
import {
  buildWorkshopConfirmationMail,
  buildWorkshopInboxMail,
  type WorkshopInquiryMailInput,
} from "../workshopSignupMail";
import {
  buildEmailChangeMail,
  buildMagicLinkMail,
  buildSaveProgressMail,
} from "./magicLinkMail";
import { getSmtpUrl } from "./env";
import {
  INVITE_LOGO_CID,
  buildRuleStakeholderInviteMail,
  stakeholderInviteReplyTo,
  type RuleStakeholderInviteMailInput,
} from "./ruleStakeholderInviteMail";
import {
  buildRuleFollowUpMail,
  type RuleFollowUpMailInput,
} from "./ruleFollowUpMail";
import {
  buildDeletedRuleMail,
  type DeletedRuleMailInput,
} from "./deletedRuleMail";
import type { MailStep } from "./mailFailure";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Full HTML document with lang + title so notices reflow and name the message. */
export function wrapHtmlMailDocument(subject: string, bodyHtml: string): string {
  if (/^\s*<!DOCTYPE html/i.test(bodyHtml)) return bodyHtml;
  return (
    `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8" />` +
    `<meta name="viewport" content="width=device-width,initial-scale=1" />` +
    `<title>${escapeHtml(subject)}</title></head>` +
    `<body style="margin:0;padding:0;background:#e4e4e4;">` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;margin:0 auto;background:#ffffff;word-break:break-word;">` +
    `<tr><td>${bodyHtml}</td></tr></table></body></html>`
  );
}

/** Display name is CommunityRule, one word, even if SMTP_FROM still has a space. */
function formatMailFrom(from: string): string {
  const trimmed = from
    .trim()
    .replace(/^"?Community Rule"?(\s*<)/, "CommunityRule$1");
  if (trimmed.includes("<")) return trimmed;
  if (trimmed.includes("@")) return `CommunityRule <${trimmed}>`;
  return trimmed;
}

export function resolveMailFrom(): string {
  const raw =
    process.env.SMTP_FROM?.trim() ||
    process.env.CLOUDRON_MAIL_FROM?.trim() ||
    "noreply@localhost";
  return formatMailFrom(raw);
}

/** Avoid quoted-printable `token=3D` wrapping that some webmail clients do not decode. */
export const MAIL_TEXT_ENCODING = "base64" as const;

/** Plaintext + HTML for one-time verify URLs. */
export function buildVerifyLinkParts(
  verifyUrl: string,
  intro: string,
  outro: string,
  linkLabel: string,
): { text: string; html: string } {
  const href = escapeHtml(verifyUrl);
  const text = `${intro}\n\n<${verifyUrl}>\n\n${outro}`;
  const html =
    `<p>${escapeHtml(intro).replace(/\n/g, "<br />")}</p>` +
    `<p><a href="${href}">${escapeHtml(linkLabel)}</a></p>` +
    `<p><a href="${href}">${href}</a></p>` +
    `<p>${escapeHtml(outro)}</p>`;
  return { text, html };
}

/**
 * In milliseconds. nodemailer's own limits let a silent server hold a mail for
 * more than ten minutes.
 */
const MAIL_TIME_LIMITS = {
  /** The first of four tries, each longer than the last: 13 seconds in all. */
  dnsTimeout: 1_000,
  connectionTimeout: 10_000,
  greetingTimeout: 10_000,
  /** Silence at any later step. A server may check a message before it answers. */
  socketTimeout: 30_000,
};

/**
 * Nobody waits for this one on a page, and a mail given up too early arrives
 * twice. A server may take a while to check a PDF.
 */
const DELETED_RULE_MAIL_TIME_LIMITS = {
  ...MAIL_TIME_LIMITS,
  socketTimeout: 60_000,
};

type OnMailStep = (_step: MailStep) => void;

/**
 * nodemailer tells how far a mail got only in its log. These names are not a
 * documented part of it, so tests/unit/mailTimeLimits.test.ts pins them.
 */
const STEP_BY_LOG_ENTRY: Partial<Record<string, MailStep>> = {
  send: "sending",
  message: "handedOver",
};

/** Takes the name of each entry and nothing else: the texts hold addresses. */
function stepLogger(onStep: OnMailStep) {
  const note = (entry?: { tnx?: string; err?: unknown }) => {
    const step = entry?.err ? undefined : STEP_BY_LOG_ENTRY[entry?.tnx ?? ""];
    if (step) onStep(step);
  };
  return {
    level: () => {},
    trace: note,
    debug: note,
    info: note,
    warn: note,
    error: note,
    fatal: note,
  };
}

/** The limits go into the address: nodemailer drops options given beside a URL. */
export function mailTransport(
  smtpUrl: string,
  limits = MAIL_TIME_LIMITS,
  onStep?: OnMailStep,
) {
  const query = Object.entries(limits).map(([name, ms]) => `${name}=${ms}`);
  const url = `${smtpUrl}?${query.join("&")}`;
  return nodemailer.createTransport(
    onStep ? new SMTPTransport({ url, logger: stepLogger(onStep) }) : url,
  );
}

/** `null` in development without a mail server, where mails go to the log. */
function smtpUrlOrLog(): string | null {
  const smtpUrl = getSmtpUrl();
  if (smtpUrl) return smtpUrl;
  if (process.env.NODE_ENV === "development") return null;
  throw new Error("CLOUDRON_MAIL_SMTP_* is not configured");
}

async function sendHtmlMail(opts: {
  to: string;
  subject: string;
  text: string;
  html: string;
  from?: string;
  replyTo?: string;
  attachments?: {
    filename: string;
    content: Buffer | Readable;
    contentType: string;
    /** For a picture the message shows itself. */
    cid?: string;
  }[];
  devLog: string;
  limits?: typeof MAIL_TIME_LIMITS;
  onStep?: OnMailStep;
}): Promise<void> {
  const smtpUrl = smtpUrlOrLog();
  if (!smtpUrl) {
    logger.info(opts.devLog);
    return;
  }

  await mailTransport(smtpUrl, opts.limits, opts.onStep).sendMail({
    from: opts.from ?? resolveMailFrom(),
    to: opts.to,
    subject: opts.subject,
    text: opts.text,
    html: opts.html,
    textEncoding: MAIL_TEXT_ENCODING,
    replyTo: opts.replyTo,
    attachments: opts.attachments,
  });
}

export async function sendMagicLinkEmail(
  to: string,
  verifyUrl: string,
  origin: string,
): Promise<void> {
  const { subject, text, html } = buildMagicLinkMail({ verifyUrl, origin });
  await sendHtmlMail({
    to,
    subject,
    text,
    html,
    devLog: `[dev] Magic link for ${to}: ${verifyUrl}`,
  });
}

/** One-time link back to a draft someone saved with their address. */
export async function sendSaveProgressEmail(input: {
  to: string;
  verifyUrl: string;
  origin: string;
  communityName?: string | null;
}): Promise<void> {
  const { subject, text, html } = buildSaveProgressMail(input);
  await sendHtmlMail({
    to: input.to,
    subject,
    text,
    html,
    devLog: `[dev] Save-progress link for ${input.to}: ${input.verifyUrl}`,
  });
}

/** Stakeholder invite after finishing a Rule (one-time link, same Mailhog pattern as magic link). */
export async function sendRuleStakeholderInviteEmail(
  input: RuleStakeholderInviteMailInput,
): Promise<void> {
  const { subject, text, html } = buildRuleStakeholderInviteMail(input);
  const replyTo = stakeholderInviteReplyTo(input.inviterEmail);
  await sendHtmlMail({
    to: input.to,
    subject,
    text,
    html,
    ...(replyTo ? { replyTo } : {}),
    ...(input.logo
      ? {
          attachments: [
            {
              filename: "logo.png",
              content: input.logo,
              contentType: "image/png",
              cid: INVITE_LOGO_CID,
            },
          ],
        }
      : {}),
    devLog: `[dev] Rule stakeholder invite (${input.communityName}) for ${input.to}: ${input.verifyUrl}`,
  });
}

/** Sender and reply address of the mails people may answer, once there is a mailbox for it. */
function helloSender(): { from: string; replyTo: string } | undefined {
  const sender = process.env.RULE_FOLLOW_UP_FROM?.trim();
  if (!sender) return undefined;
  const from = formatMailFrom(sender);
  return { from, replyTo: from };
}

/** 48-hour print follow-up to the address that holds the pen. */
export async function sendRuleFollowUpEmail(
  input: RuleFollowUpMailInput,
): Promise<void> {
  const { subject, text, html } = buildRuleFollowUpMail(input);
  await sendHtmlMail({
    to: input.to,
    ...helloSender(),
    subject,
    text,
    html,
    devLog: `[dev] Rule follow-up mail for ${input.to}`,
  });
}

/** nodemailer would encode the whole file at once, for every person anew. */
function* pieces(content: Uint8Array): Generator<Uint8Array> {
  const size = 64 * 1024;
  for (let at = 0; at < content.length; at += size) {
    yield content.subarray(at, at + size);
  }
}

/** The PDF of a Rule its owner deletes, for one person who was invited. */
export async function sendDeletedRuleEmail(
  input: DeletedRuleMailInput,
): Promise<void> {
  const { subject, text, html } = buildDeletedRuleMail(input);
  await sendHtmlMail({
    to: input.to,
    subject,
    text,
    html,
    attachments: [
      {
        filename: input.pdf.filename,
        content: Readable.from(pieces(input.pdf.content), {
          objectMode: false,
        }),
        contentType: "application/pdf",
      },
    ],
    devLog: `[dev] Copy of a deleted Rule for ${input.to}: ${input.pdfUrl}`,
    limits: DELETED_RULE_MAIL_TIME_LIMITS,
    onStep: input.onStep,
  });
}

/** Connects and logs in as for the mail above. Throws when that fails. */
export async function checkDeletedRuleMailServer(): Promise<void> {
  const smtpUrl = smtpUrlOrLog();
  if (!smtpUrl) return;
  await mailTransport(smtpUrl, DELETED_RULE_MAIL_TIME_LIMITS).verify();
}

/** Notify support/organizers when a visitor submits the Ask an organizer form. */
export async function sendOrganizerInquiryNotification(params: {
  /** Destination inbox (e.g. from ORGANIZER_INQUIRY_TO). */
  to: string;
  fromEmail: string;
  visitorEmail: string;
  message: string;
  requestId: string;
}): Promise<void> {
  const { to, fromEmail, visitorEmail, message, requestId } = params;
  const text = `Request ID: ${requestId}\nFrom: ${visitorEmail}\n\n${message}\n`;
  const subject = `Ask an organizer inquiry from ${visitorEmail}`;
  const html = wrapHtmlMailDocument(
    subject,
    `<p>Request ID: ${escapeHtml(requestId)}<br />From: ${escapeHtml(visitorEmail)}</p>` +
      `<pre style="white-space:pre-wrap;word-break:break-word;">${escapeHtml(message)}</pre>`,
  );
  await sendHtmlMail({
    to,
    from: fromEmail,
    replyTo: visitorEmail,
    subject,
    text,
    html,
    devLog: `[dev] Organizer inquiry (request ${requestId}) from ${visitorEmail} to ${to}:\n${message}`,
  });
}

export async function sendWorkshopInquiryNotification(
  input: WorkshopInquiryMailInput & { to: string },
): Promise<void> {
  const { subject, text, html } = buildWorkshopInboxMail(input);
  await sendHtmlMail({
    to: input.to,
    replyTo: input.values.email,
    subject,
    text,
    html,
    devLog: `[dev] Workshop inquiry ${input.requestId} from ${input.values.email} to ${input.to}:\n${text}`,
  });
}

export async function sendWorkshopInquiryConfirmation(
  input: Parameters<typeof buildWorkshopConfirmationMail>[0] & { to: string },
): Promise<void> {
  const { subject, text, html } = buildWorkshopConfirmationMail(input);
  await sendHtmlMail({
    to: input.to,
    ...helloSender(),
    subject,
    text,
    html: wrapHtmlMailDocument(subject, html),
    devLog: `[dev] Workshop confirmation for ${input.to} (large=${input.largeOrganization})`,
  });
}

export async function sendEmailChangeEmail(
  to: string,
  verifyUrl: string,
  origin: string,
): Promise<void> {
  const { subject, text, html } = buildEmailChangeMail({ verifyUrl, origin });
  await sendHtmlMail({
    to,
    subject,
    text,
    html,
    devLog: `[dev] Email change verify for ${to}: ${verifyUrl}`,
  });
}

/** Tell the current address that someone asked to change the login email. */
export async function sendEmailChangeNoticeToCurrentAddress(
  to: string,
): Promise<void> {
  const subject = "Your CommunityRule login email was asked to change";
  const intro =
    "Someone asked to change the login email on this CommunityRule account. If this was you, confirm from the new address. If it was not, you can ignore this. Your login is unchanged until the new address is confirmed.";
  await sendHtmlMail({
    to,
    subject,
    text: intro,
    html: wrapHtmlMailDocument(subject, `<p>${escapeHtml(intro)}</p>`),
    devLog: `[dev] Email change notice for current address ${to}`,
  });
}
