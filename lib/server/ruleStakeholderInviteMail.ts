import { ASSETS, getAssetPath } from "../assetUtils";
import { mailLegalFooterHtml, mailLegalFooterUrls } from "./mailLegalFooter";
import { MAIL_PHONE_STYLE } from "./mailPhoneStyle";
import { onOneLine } from "../create/howToSuggestChanges";
import { tidyInviteMessage } from "../create/inviteMessage";
import {
  clipCommunityInviteDescription,
  communityInviteInitials,
  communityPossessive,
  inviteRuleCountsLabel,
} from "../create/ruleInviteCardMeta";
import type { RuleAgreement } from "../ruleAgreement";

export const RULE_STAKEHOLDER_INVITE_LOGO_PATH = getAssetPath(ASSETS.LOGO_MARK);

/** 2x PNG: Gmail and Outlook drop SVG. */
export const MAIL_MEDLAB_LOGO_PATH = getAssetPath("assets/logos/medlab.png");

export const MAIL_MADE_BY =
  "CommunityRule is made by the Media Economies Design Lab at the University of Colorado Boulder. 1511 University Ave, Boulder, CO 80309";

const MAILBOX_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Reply-To only when the inviter value is a mailbox. */
export function stakeholderInviteReplyTo(
  inviterEmail: string,
): string | undefined {
  const mailbox = inviterEmail.trim().toLowerCase();
  if (!MAILBOX_PATTERN.test(mailbox)) return undefined;
  return mailbox;
}

/** Names the logo inside the email, so the card can show it. */
export const INVITE_LOGO_CID = "community-logo";

const PREVIEW_TEXT =
  "It covers how the community talks, who belongs, how it decides and what happens when people disagree.";

const SUGGEST_LEAD = "Something does not fit?";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function ruleStakeholderInviteCopyUrl(verifyUrl: string): string {
  return `${verifyUrl}${verifyUrl.includes("?") ? "&" : "?"}copy=1`;
}

/** What the Rule's record says when the mail goes out, not when it was asked for. */
export type InviteAgreement = Pick<RuleAgreement, "recorded" | "date">;

function agreementLine({ recorded, date }: InviteAgreement): string {
  if (!recorded) {
    return "This is a first version for your community to talk through. Nobody has agreed to it yet.";
  }
  // A Rule that changed after its community agreed needs its own line here,
  // before these two. The record does not say so yet.
  const day = onOneLine(date ?? "").replace(/\.+$/, "");
  return day
    ? `Your community agreed to it on ${day}.`
    : "Your community agreed to it.";
}

export type RuleStakeholderInviteMailInput = {
  to: string;
  verifyUrl: string;
  origin: string;
  communityName: string;
  inviterEmail: string;
  agreement: InviteAgreement;
  /** Belongs to one send. Mails sent later for the same person have none. */
  message?: string;
  summary?: string | null;
  document?: unknown;
  /** The community's logo, sent along as {@link INVITE_LOGO_CID}. Without it the card shows initials. */
  logo?: Buffer | null;
};

export type RuleStakeholderInviteMailContent = {
  subject: string;
  previewText: string;
  text: string;
  html: string;
};

export function buildRuleStakeholderInviteMail(
  input: RuleStakeholderInviteMailInput,
): RuleStakeholderInviteMailContent {
  const communityName = input.communityName.trim() || "A community";
  const inviterEmail = input.inviterEmail.trim().toLowerCase();
  const origin = input.origin.replace(/\/$/, "");
  const verifyUrl = input.verifyUrl;
  const copyUrl = ruleStakeholderInviteCopyUrl(verifyUrl);
  const possessive = communityPossessive(communityName);
  const description = clipCommunityInviteDescription(input.summary);
  const initials = communityInviteInitials(communityName);
  const countsLabel = inviteRuleCountsLabel(input.document);
  const subject = `Read ${possessive} Rule`;
  const intro = `${inviterEmail} invited you. This Rule sets out how the community talks, who belongs, how it decides and what happens when people disagree. ${agreementLine(input.agreement)}`;
  const message = tidyInviteMessage(input.message);
  const from = `From ${inviterEmail}`;
  const suggest = `${SUGGEST_LEAD} Reply to this email to tell ${inviterEmail} or bring it to your next meeting.`;
  const privacy = `Every Rule starts private. Only the people ${communityName} invites can read it until the person who made it turns on a link that anyone can open. A Rule is public and featured only when a community asks us in writing.`;
  const ownLink =
    "This link is only for you. It works once. Anyone who opens it will be logged in as you, so do not forward this email. To read the Rule again, log in at communityrule.info with this address.";
  const copyLead =
    "Writing a Rule for another community? Make a copy of this one and change what does not fit.";
  const why = `You got this email because ${inviterEmail} invited this address to read ${possessive} Rule. If you do not know the community, you can ignore this email.`;
  const { aboutUrl, privacyUrl } = mailLegalFooterUrls(origin);
  const logoUrl = `${origin}${RULE_STAKEHOLDER_INVITE_LOGO_PATH}`;

  const text = [
    subject,
    "",
    intro,
    "",
    ...(message ? [from, message, ""] : []),
    "Read the Rule",
    verifyUrl,
    "",
    suggest,
    "",
    privacy,
    "",
    ownLink,
    "",
    copyLead,
    copyUrl,
    "",
    why,
    "",
    MAIL_MADE_BY,
    ...(privacyUrl ? [`Privacy ${privacyUrl}`] : []),
    `About CommunityRule ${aboutUrl}`,
  ].join("\n");

  const html = inviteHtml({
    subject,
    intro,
    message,
    from,
    verifyUrl,
    copyUrl,
    communityName,
    description,
    initials,
    hasLogo: Boolean(input.logo),
    countsLabel,
    suggest,
    privacy,
    ownLink,
    copyLead,
    why,
    origin,
    logoUrl,
    medlabLogoUrl: `${origin}${MAIL_MEDLAB_LOGO_PATH}`,
  });

  return { subject, previewText: PREVIEW_TEXT, text, html };
}

function inviteHtml(opts: {
  subject: string;
  intro: string;
  message: string;
  from: string;
  verifyUrl: string;
  copyUrl: string;
  communityName: string;
  description: string;
  initials: string;
  hasLogo: boolean;
  countsLabel: string;
  suggest: string;
  privacy: string;
  ownLink: string;
  copyLead: string;
  why: string;
  origin: string;
  logoUrl: string;
  medlabLogoUrl: string;
}): string {
  const heading = escapeHtml(opts.subject);
  const intro = escapeHtml(opts.intro);
  const messageHtml = opts.message
    ? `
            <table role="presentation" cellpadding="0" cellspacing="0">
              <tr>
                <td style="border-left:1px solid #000000;padding:0 0 0 16px;">
                  <p style="margin:0 0 4px;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:24px;font-weight:500;color:#000000;">${escapeHtml(opts.from)}</p>
                  <p style="margin:0;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:24px;color:#303030;">${escapeHtml(
                    opts.message,
                  ).replace(/\n/g, "<br />")}</p>
                </td>
              </tr>
            </table>`
    : "";
  const verifyHref = escapeHtml(opts.verifyUrl);
  const copyHref = escapeHtml(opts.copyUrl);
  const name = escapeHtml(opts.communityName);
  const description = escapeHtml(opts.description);
  const initials = escapeHtml(opts.initials);
  const counts = escapeHtml(opts.countsLabel);
  const suggestHtml = leadInHtml(SUGGEST_LEAD, opts.suggest);
  const privacyHtml = privacyHtmlWithLead(opts.privacy);
  const copyHtml =
    `<strong style="color:#000000;">Writing a Rule for another community?</strong>` +
    ` <a href="${copyHref}" style="color:#000000;text-decoration:underline;">Make a copy</a>` +
    ` of this one and change what does not fit.`;
  const why = escapeHtml(opts.why);
  const logoUrl = escapeHtml(opts.logoUrl);
  const cardBody = description
    ? `<p style="margin:16px 0 0;font-family:Inter,Arial,sans-serif;font-size:14px;line-height:20px;color:#000000;">${description}</p>`
    : "";

  const disc = opts.hasLogo
    ? `<img src="cid:${INVITE_LOGO_CID}" width="56" height="56" alt="" style="display:block;border:0;width:56px;height:56px;border-radius:9999px;" />`
    : `<div style="width:56px;height:56px;border-radius:9999px;background:#fffdd2;font-family:Inter,Arial,sans-serif;font-size:24px;line-height:56px;font-weight:500;color:#000000;text-align:center;">${initials}</div>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${heading}</title>
${MAIL_PHONE_STYLE}
</head>
<body style="margin:0;padding:0;background:#e4e4e4;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escapeHtml(
    PREVIEW_TEXT,
  )}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e4e4e4;">
  <tr>
    <td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;word-break:break-word;">
        <tr>
          <td class="mail-side" style="background:#000000;padding:24px 32px;">
            <table role="presentation" cellpadding="0" cellspacing="0">
              <tr>
                <td style="font-family:'Bricolage Grotesque',Arial,sans-serif;font-size:22px;line-height:27px;color:#ffffff;padding-right:6px;">CommunityRule</td>
                <td>
                  <img src="${logoUrl}" width="27" height="27" alt="" style="display:block;border:0;width:27px;height:27px;" />
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td class="mail-side" style="padding:40px 32px 56px;">
            <h1 class="mail-heading" style="margin:0 0 16px;font-family:'Bricolage Grotesque',Arial,sans-serif;font-size:36px;line-height:44px;font-weight:700;color:#000000;">${heading}</h1>
            <p style="margin:0 0 ${opts.message ? "16px" : "32px"};font-family:Inter,Arial,sans-serif;font-size:16px;line-height:24px;color:#303030;">${intro}</p>${messageHtml}
            <p style="margin:${opts.message ? "32px" : "0"} 0 16px;">
              <a href="${verifyHref}" class="mail-button" style="display:inline-block;background:#141414;color:#ffffff;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:20px;font-weight:500;text-decoration:none;border-radius:9999px;padding:12px 16px;">Read the Rule</a>
            </p>
            <p style="margin:0 0 4px;font-family:Inter,Arial,sans-serif;font-size:14px;line-height:20px;color:#464646;">Or paste this link into a browser</p>
            <p style="margin:0 0 32px;font-family:Inter,Arial,sans-serif;font-size:14px;line-height:20px;">
              <a href="${verifyHref}" style="color:#000000;text-decoration:underline;">${verifyHref}</a>
            </p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#c9fef9;border-radius:12px;box-shadow:0 0 48px rgba(0,0,0,0.1);">
              <tr>
                <td style="padding:16px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-bottom:1px solid #000000;">
                    <tr>
                      <td width="74" valign="middle" style="padding:8px 8px 8px 4px;">
                        ${disc}
                      </td>
                      <td valign="middle" style="border-left:1px solid #000000;padding:12px 16px;font-family:'Bricolage Grotesque',Arial,sans-serif;font-size:20px;line-height:28px;font-weight:700;color:#000000;">${name}</td>
                    </tr>
                  </table>
                  ${cardBody}
                  <p style="margin:16px 0 0;">
                    <span style="display:inline-block;background:#303030;color:#c9fef9;font-family:Inter,Arial,sans-serif;font-size:10px;line-height:12px;font-weight:500;letter-spacing:0.2px;text-transform:uppercase;border-radius:2px;padding:2px 4px;">${counts}</span>
                  </p>
                </td>
              </tr>
            </table>
            <div style="height:1px;background:#e4e4e4;margin:32px 0;"></div>
            <p style="margin:0 0 20px;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:24px;color:#303030;">${suggestHtml}</p>
            <p style="margin:0 0 20px;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:24px;color:#303030;">${privacyHtml}</p>
            <p style="margin:0 0 20px;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:24px;color:#303030;">${escapeHtml(opts.ownLink)}</p>
            <p style="margin:0 0 32px;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:24px;color:#303030;">${copyHtml}</p>
            <div style="border-top:1px solid #e4e4e4;padding-top:24px;">
              <p style="margin:0 0 12px;font-family:Inter,Arial,sans-serif;font-size:14px;line-height:20px;color:#464646;">${why}</p>
              <img src="${escapeHtml(opts.medlabLogoUrl)}" width="98" height="24" alt="MEDLab" style="display:block;border:0;width:98px;height:24px;margin:0 0 12px;" />
              <p style="margin:0 0 12px;font-family:Inter,Arial,sans-serif;font-size:14px;line-height:20px;color:#464646;">${escapeHtml(MAIL_MADE_BY)}</p>
              <p style="margin:0;font-family:Inter,Arial,sans-serif;font-size:14px;line-height:20px;color:#464646;">
                ${mailLegalFooterHtml(opts.origin)}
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
}

function privacyHtmlWithLead(privacy: string): string {
  const lead = "Every Rule starts private.";
  if (privacy.startsWith(lead)) {
    return `<strong style="color:#000000;">${escapeHtml(lead)}</strong>${escapeHtml(
      privacy.slice(lead.length),
    )}`;
  }
  return escapeHtml(privacy);
}

function leadInHtml(lead: string, full: string): string {
  if (full.startsWith(lead)) {
    return `<strong style="color:#000000;">${escapeHtml(lead)}</strong>${escapeHtml(
      full.slice(lead.length),
    )}`;
  }
  return escapeHtml(full);
}
