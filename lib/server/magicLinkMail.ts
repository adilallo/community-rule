import { ASSETS, getAssetPath } from "../assetUtils";
import { communityPossessive } from "../create/ruleInviteCardMeta";
import { MAGIC_LINK_TTL_MINUTES } from "../privacyRetention";
import { mailLegalFooterHtml, mailLegalFooterUrls } from "./mailLegalFooter";
import { MAIL_PHONE_STYLE } from "./mailPhoneStyle";

export const MAGIC_LINK_LOGO_PATH = getAssetPath(ASSETS.LOGO_MARK);
/** 2x PNG: Gmail and Outlook drop SVG. */
export const MEDLAB_LOGO_PATH = getAssetPath("assets/logos/medlab.png");

const MADE_BY =
  "CommunityRule is made by the Media Economies Design Lab at the University of Colorado Boulder. 1511 University Ave, Boulder, CO 80309";

export type MagicLinkMailInput = {
  verifyUrl: string;
  origin: string;
};

export type MagicLinkMailContent = {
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

type BrandedVerifyMailCopy = {
  verifyUrl: string;
  origin: string;
  subject: string;
  previewText: string;
  heading: string;
  intro: string;
  /** The login frame draws its introduction smaller than the others. */
  introFontSize?: number;
  buttonLabel: string;
  /** Small print under the button. */
  buttonNote?: string;
  closing: string;
  why: string;
  privacyLabel?: string;
  /** The save-progress frame shows `why` in the footer; the others keep it to plain text. */
  hasVisibleWhy?: boolean;
};

function buildBrandedVerifyMail(
  copy: BrandedVerifyMailCopy,
): MagicLinkMailContent {
  const origin = copy.origin.replace(/\/$/, "");
  const { aboutUrl, privacyUrl } = mailLegalFooterUrls(origin);
  const logoUrl = `${origin}${MAGIC_LINK_LOGO_PATH}`;
  const medlabLogoUrl = `${origin}${MEDLAB_LOGO_PATH}`;
  const href = escapeHtml(copy.verifyUrl);
  const buttonNoteHtml = copy.buttonNote
    ? `
            <p style="margin:0 0 32px;font-family:Inter,Arial,sans-serif;font-size:14px;line-height:20px;color:#464646;">${escapeHtml(copy.buttonNote)}</p>`
    : "";
  const whyHtml = copy.hasVisibleWhy
    ? `
              <p style="margin:0 0 12px;font-family:Inter,Arial,sans-serif;font-size:14px;line-height:20px;color:#464646;">${escapeHtml(copy.why)}</p>`
    : "";

  const text = [
    copy.heading,
    "",
    copy.intro,
    "",
    `${copy.buttonLabel}: ${copy.verifyUrl}`,
    "",
    ...(copy.buttonNote ? [copy.buttonNote, ""] : []),
    copy.closing,
    "",
    MADE_BY,
    ...(privacyUrl ? [`${copy.privacyLabel ?? "Privacy"} ${privacyUrl}`] : []),
    `About CommunityRule ${aboutUrl}`,
    "",
    copy.why,
  ].join("\n");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(copy.subject)}</title>
${MAIL_PHONE_STYLE}
</head>
<body style="margin:0;padding:0;background:#e4e4e4;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escapeHtml(
    copy.previewText,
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
                  <img src="${escapeHtml(logoUrl)}" width="27" height="27" alt="" style="display:block;border:0;width:27px;height:27px;" />
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td class="mail-side" style="padding:40px 32px 56px;">
            <h1 class="mail-heading" style="margin:0 0 16px;font-family:'Bricolage Grotesque',Arial,sans-serif;font-size:36px;line-height:44px;font-weight:700;color:#000000;">${escapeHtml(copy.heading)}</h1>
            <p style="margin:0 0 32px;font-family:Inter,Arial,sans-serif;font-size:${copy.introFontSize ?? 18}px;line-height:24px;color:#303030;">${escapeHtml(copy.intro)}</p>
            <p style="margin:0 0 ${copy.buttonNote ? "16px" : "32px"};">
              <a href="${href}" class="mail-button" style="display:inline-block;background:#141414;color:#ffffff;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:20px;font-weight:500;text-decoration:none;border-radius:9999px;padding:12px 16px;">${escapeHtml(copy.buttonLabel)}</a>
            </p>${buttonNoteHtml}
            <div style="height:1px;background:#e4e4e4;margin:0 0 32px;"></div>
            <p style="margin:0 0 32px;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:24px;color:#303030;">${escapeHtml(copy.closing)}</p>
            <div style="border-top:1px solid #e4e4e4;padding-top:24px;">${whyHtml}
              <img src="${escapeHtml(medlabLogoUrl)}" width="98" height="24" alt="MEDLab" style="display:block;border:0;width:98px;height:24px;margin:0 0 12px;" />
              <p style="margin:0 0 12px;font-family:Inter,Arial,sans-serif;font-size:14px;line-height:20px;color:#464646;">${escapeHtml(MADE_BY)}</p>
              <p style="margin:0;font-family:Inter,Arial,sans-serif;font-size:14px;line-height:20px;color:#464646;">
                ${mailLegalFooterHtml(origin, copy.privacyLabel)}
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

  return {
    subject: copy.subject,
    previewText: copy.previewText,
    text,
    html,
  };
}

export function buildMagicLinkMail(
  input: MagicLinkMailInput,
): MagicLinkMailContent {
  const minutes = MAGIC_LINK_TTL_MINUTES;
  const origin = input.origin.replace(/\/$/, "");
  return buildBrandedVerifyMail({
    verifyUrl: input.verifyUrl,
    origin,
    subject: "Your login link for CommunityRule",
    previewText: `The link works once and expires in ${minutes} minutes.`,
    heading: "Log in to CommunityRule",
    intro: `Use the button to log in. The link works once and expires in ${minutes} minutes.`,
    introFontSize: 16,
    buttonLabel: "Log in",
    closing:
      "If you did not ask to log in, ignore this email. Do not forward it. Anyone who opens the link will be logged in as you.",
    privacyLabel: "Privacy policy",
    why: `You got this email because you asked to log in at ${originHost(origin)}.`,
  });
}

export function buildEmailChangeMail(
  input: MagicLinkMailInput,
): MagicLinkMailContent {
  const minutes = MAGIC_LINK_TTL_MINUTES;
  const origin = input.origin.replace(/\/$/, "");
  return buildBrandedVerifyMail({
    verifyUrl: input.verifyUrl,
    origin,
    subject: "Confirm your new CommunityRule email",
    previewText: `It works once, for ${minutes} minutes.`,
    heading: "Confirm your new email",
    intro: `Use the button to confirm the new address on your CommunityRule account. It works once, for ${minutes} minutes.`,
    buttonLabel: "Confirm email",
    closing:
      "If you did not request this change, ignore this email. Your current login is unchanged until you confirm.",
    why: `You got this email because you asked to change the email on your CommunityRule account at ${originHost(origin)}.`,
  });
}

/** Longer than any name the create flow accepts. */
const SAVED_DRAFT_NAME_MAX_CHARS = 100;

/**
 * The name comes from a request anyone can make for any address, so a name
 * that a mail app could turn into a link never reaches the mail.
 */
function safeCommunityNameForMail(raw: string | null | undefined): string {
  const name = (raw ?? "").replace(/[\p{Cc}‪-‮⁦-⁩\s]+/gu, " ").trim();
  if (name.length > SAVED_DRAFT_NAME_MAX_CHARS) return "";
  if (/:\/\/|@|\bwww\.|[\p{L}\p{N}]\.\p{L}{2,}/iu.test(name)) return "";
  return name;
}

export type SaveProgressMailInput = MagicLinkMailInput & {
  communityName?: string | null;
};

export function buildSaveProgressMail(
  input: SaveProgressMailInput,
): MagicLinkMailContent {
  const origin = input.origin.replace(/\/$/, "");
  const host = originHost(origin);
  const name = safeCommunityNameForMail(input.communityName);
  const possessive = name ? communityPossessive(name) : null;
  return buildBrandedVerifyMail({
    verifyUrl: input.verifyUrl,
    origin,
    subject: possessive
      ? `Your draft of ${possessive} Rule is saved`
      : "Your draft Rule is saved",
    previewText: "Pick up where you left off.",
    heading: "Your draft is saved",
    intro: `You can pick up ${possessive ?? "your"} Rule where you left off. The button logs you in and opens your draft.`,
    buttonLabel: "Open your draft",
    buttonNote: `The link works once and expires in ${MAGIC_LINK_TTL_MINUTES} minutes. After that, log in at ${host} with this email address.`,
    closing:
      "Only you can see your draft until you invite people or turn on a link.",
    why: `You got this email because you saved a draft at ${host}.`,
    hasVisibleWhy: true,
  });
}
