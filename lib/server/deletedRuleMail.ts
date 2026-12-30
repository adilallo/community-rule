import { mailLegalFooterHtml, mailLegalFooterUrls } from "./mailLegalFooter";
import { RULE_FOLLOW_UP_LOGO_PATH } from "./ruleFollowUpMail";
import {
  MAIL_MADE_BY,
  MAIL_MEDLAB_LOGO_PATH,
} from "./ruleStakeholderInviteMail";
import { communityPossessive } from "../create/ruleInviteCardMeta";
import { DELETED_RULE_COPY_TTL_DAYS } from "../privacyRetention";
import type { MailStep } from "./mailFailure";

export type DeletedRuleMailInput = {
  to: string;
  origin: string;
  communityName: string;
  /** Works for 30 days. */
  pdfUrl: string;
  pdf: { filename: string; content: Uint8Array };
  onStep?: (_step: MailStep) => void;
};

export type DeletedRuleMailContent = {
  subject: string;
  previewText: string;
  text: string;
  html: string;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function originHost(origin: string): string {
  try {
    return new URL(origin).host;
  } catch {
    return origin.replace(/^https?:\/\//, "").replace(/\/$/, "");
  }
}

const HEADING = "Keep your copy of this Rule";
const BUTTON = "Download the PDF";
const SIGN_OFF = "The CommunityRule Creative Team";

/**
 * The PDF for someone who was invited to a Rule its owner deletes. The mail
 * leaves before the Rule is gone, so it says "is deleting", never "deleted".
 */
export function buildDeletedRuleMail(
  input: Omit<DeletedRuleMailInput, "to" | "pdf" | "onStep">,
): DeletedRuleMailContent {
  const communityName = input.communityName.trim() || "A community";
  const origin = input.origin.replace(/\/$/, "");
  const host = originHost(origin);
  const subject = `Your copy of ${communityPossessive(communityName)} Rule`;
  const previewText = "The PDF is attached.";
  const intro = `The person who made the Rule of ${communityName} is deleting it, so you can no longer read it on ${host}. Your copy is attached.`;
  const linkNote = `This link works for ${DELETED_RULE_COPY_TTL_DAYS} days, so save the attached PDF.`;
  const why = `You got this because someone invited you to read this Rule at ${host}.`;
  const { aboutUrl, privacyUrl } = mailLegalFooterUrls(origin);

  const text = [
    HEADING,
    "",
    intro,
    "",
    BUTTON,
    input.pdfUrl,
    "",
    linkNote,
    "",
    SIGN_OFF,
    "",
    why,
    "",
    MAIL_MADE_BY,
    ...(privacyUrl ? [`Privacy ${privacyUrl}`] : []),
    `About CommunityRule ${aboutUrl}`,
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background:#e4e4e4;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escapeHtml(previewText)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e4e4e4;">
  <tr>
    <td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;word-break:break-word;">
        <tr>
          <td style="background:#000000;padding:24px 32px;">
            <table role="presentation" cellpadding="0" cellspacing="0">
              <tr>
                <td style="font-family:'Bricolage Grotesque',Arial,sans-serif;font-size:22px;line-height:27px;color:#ffffff;padding-right:6px;">CommunityRule</td>
                <td>
                  <img src="${escapeHtml(`${origin}${RULE_FOLLOW_UP_LOGO_PATH}`)}" width="27" height="27" alt="" style="display:block;border:0;width:27px;height:27px;" />
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:40px 32px 56px;">
            <h1 style="margin:0 0 16px;font-family:'Bricolage Grotesque',Arial,sans-serif;font-size:36px;line-height:44px;font-weight:700;color:#000000;">${HEADING}</h1>
            <p style="margin:0 0 32px;font-family:Inter,Arial,sans-serif;font-size:18px;line-height:24px;color:#303030;">${escapeHtml(intro)}</p>
            <p style="margin:0 0 16px;">
              <a href="${escapeHtml(input.pdfUrl)}" style="display:inline-block;background:#141414;color:#ffffff;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:20px;font-weight:500;text-decoration:none;border-radius:9999px;padding:12px 16px;">${BUTTON}</a>
            </p>
            <p style="margin:0 0 32px;font-family:Inter,Arial,sans-serif;font-size:14px;line-height:20px;color:#464646;">${linkNote}</p>
            <p style="margin:0 0 32px;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:24px;color:#303030;">${SIGN_OFF}</p>
            <div style="border-top:1px solid #e4e4e4;padding-top:24px;">
              <p style="margin:0 0 12px;font-family:Inter,Arial,sans-serif;font-size:14px;line-height:20px;color:#464646;">${escapeHtml(why)}</p>
              <img src="${escapeHtml(`${origin}${MAIL_MEDLAB_LOGO_PATH}`)}" width="98" height="24" alt="MEDLab" style="display:block;border:0;width:98px;height:24px;margin:0 0 12px;" />
              <p style="margin:0 0 12px;font-family:Inter,Arial,sans-serif;font-size:14px;line-height:20px;color:#464646;">${escapeHtml(MAIL_MADE_BY)}</p>
              <p style="margin:0;font-family:Inter,Arial,sans-serif;font-size:14px;line-height:20px;color:#464646;">
                ${mailLegalFooterHtml(origin)}
              </p>
            </div>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;

  return { subject, previewText, text, html };
}
