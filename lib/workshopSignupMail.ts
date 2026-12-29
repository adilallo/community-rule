import workshopsMessages from "../messages/en/pages/workshops.json";
import { ASSETS, getAssetPath } from "./assetUtils";
import { isPageEnabled } from "./pageSwitches";
import { MEDLAB_LOGO_PATH } from "./server/magicLinkMail";
import {
  mailLegalFooterHtml,
  mailLegalFooterUrls,
} from "./server/mailLegalFooter";
import { MAIL_PHONE_STYLE } from "./server/mailPhoneStyle";
import type { WorkshopFormValues } from "./workshopSignup";

/** The address as the kit line in `confirmationMail.kit` prints it. */
const KIT_ADDRESS = "communityrule.info/kit";

const BODY_TEXT =
  "font-family:Inter,Arial,sans-serif;font-size:16px;line-height:24px;color:#303030;";
const SMALL_TEXT =
  "font-family:Inter,Arial,sans-serif;font-size:14px;line-height:20px;color:#464646;";

export interface WorkshopInquiryMailInput {
  values: WorkshopFormValues;
  routeNote: string;
  largeOrganization: boolean;
  requestId: string;
  schedulingUrl: string;
}

function line(label: string, value: string): string {
  const trimmed = value.trim();
  return trimmed.length > 0 ? `${label}: ${trimmed}` : `${label}:`;
}

/** Inbox note for the team. Includes the answers and a route. No price. */
export function buildWorkshopInboxMail(input: WorkshopInquiryMailInput): {
  subject: string;
  text: string;
  html: string;
} {
  const { values } = input;
  const challenges = values.challenges.join(", ");
  const text = [
    `Request ID: ${input.requestId}`,
    line("Organization", values.organizationName),
    line("Kind", values.organizationKind),
    line("Members", values.memberCount),
    `Large organization: ${input.largeOrganization ? "yes" : "no"}`,
    line("Route", input.routeNote),
    line("Name", values.contactName),
    line("Email", values.email),
    line("Role", values.role),
    line("Challenges", challenges),
    line("Something else", values.challengeOther),
    line("Unspoken question", values.unspokenQuestion),
    line("Page", values.sourcePage),
    line("Link", values.sourceUrl),
  ].join("\n");

  const html = text
    .split("\n")
    .map((row) => `<p>${escapeHtml(row)}</p>`)
    .join("");

  return {
    subject: `Workshop inquiry from ${values.organizationName}`,
    text,
    html,
  };
}

export interface WorkshopConfirmationMailInput {
  largeOrganization: boolean;
  schedulingUrl: string;
  organizationName: string;
  /** Address of the site the form was sent from. Links in the mail go there. */
  origin: string;
}

/**
 * Anyone can name any address on the form, so this mail can reach a stranger.
 * A name that reads as a web address is left out, or the form would send
 * strangers a link of the writer's choosing.
 */
function mailableOrganizationName(name: string): string {
  const clean = name.replace(/\s+/g, " ").trim();
  return /:\/\/|\bwww\.|[^\s.]\.[a-z]{2,}/i.test(clean) ? "" : clean;
}

/**
 * Confirmation to the person who wrote. Promises two working days and names no
 * price. Figma: "Workshop confirmation - Email" (25219:138039) and "Workshop
 * confirmation - Email, 1,000+ members" (25219:138078).
 */
export function buildWorkshopConfirmationMail(
  input: WorkshopConfirmationMailInput,
): { subject: string; text: string; html: string } {
  const copy = workshopsMessages.confirmationMail;
  const origin = input.origin.replace(/\/$/, "");
  const { aboutUrl, privacyUrl } = mailLegalFooterUrls(origin);
  const organization = mailableOrganizationName(input.organizationName);
  const preview = organization
    ? copy.preview.replace("{organization}", () => organization)
    : copy.previewUnnamed;
  const intro = `${preview} ${copy.reply}`;
  const bookingUrl = input.largeOrganization ? input.schedulingUrl.trim() : "";
  const why = copy.why.replace("{host}", () => new URL(origin).host);

  const hasKit = isPageEnabled("kit");

  const text = [
    copy.heading,
    intro,
    ...(bookingUrl
      ? [`${copy.scheduleLead}\n${copy.scheduleButton}: ${bookingUrl}`]
      : []),
    ...(hasKit ? [copy.kit] : []),
    copy.signOff,
    why,
    copy.madeBy,
    [
      ...(privacyUrl ? [`Privacy policy ${privacyUrl}`] : []),
      `About CommunityRule ${aboutUrl}`,
    ].join("\n"),
  ].join("\n\n");

  const kitHtml = hasKit
    ? `<p style="${BODY_TEXT}margin:0 0 20px;">${escapeHtml(copy.kit).replace(
        KIT_ADDRESS,
        `<a href="${escapeHtml(`${origin}/kit`)}" style="color:#303030;text-decoration:underline;">${KIT_ADDRESS}</a>`,
      )}</p>`
    : "";
  const divider = `<div style="height:1px;background:#e4e4e4;margin:0 0 32px;"></div>`;
  const booking = bookingUrl
    ? `<p style="${SMALL_TEXT}margin:0 0 16px;">${escapeHtml(copy.scheduleLead)}</p>
            <p style="margin:0 0 32px;"><a href="${escapeHtml(bookingUrl)}" class="mail-button" style="display:inline-block;background:#141414;color:#ffffff;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:20px;font-weight:500;text-decoration:none;border-radius:9999px;padding:12px 16px;">${escapeHtml(copy.scheduleButton)}</a></p>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(copy.subject)}</title>
${MAIL_PHONE_STYLE}
</head>
<body style="margin:0;padding:0;background:#e4e4e4;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escapeHtml(preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e4e4e4;">
  <tr>
    <td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;word-break:break-word;">
        <tr>
          <td class="mail-side" style="background:#000000;padding:24px 32px;">
            <table role="presentation" cellpadding="0" cellspacing="0">
              <tr>
                <td style="font-family:'Bricolage Grotesque',Arial,sans-serif;font-size:22px;line-height:27px;color:#ffffff;padding-right:6px;">CommunityRule</td>
                <td><img src="${escapeHtml(`${origin}${getAssetPath(ASSETS.LOGO_MARK)}`)}" width="27" height="27" alt="" style="display:block;border:0;width:27px;height:27px;" /></td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td class="mail-side" style="padding:40px 32px 56px;">
            <h1 class="mail-heading" style="margin:0 0 16px;font-family:'Bricolage Grotesque',Arial,sans-serif;font-size:36px;line-height:44px;font-weight:700;color:#000000;">${escapeHtml(copy.heading)}</h1>
            <p style="${BODY_TEXT}margin:0 0 32px;">${escapeHtml(intro)}</p>
            ${booking}
            ${divider}
            ${kitHtml}
            <p style="${BODY_TEXT}margin:0 0 32px;">${escapeHtml(copy.signOff)}</p>
            <div style="border-top:1px solid #e4e4e4;padding-top:24px;">
              <p style="${SMALL_TEXT}margin:0 0 12px;">${escapeHtml(why)}</p>
              <img src="${escapeHtml(`${origin}${MEDLAB_LOGO_PATH}`)}" width="98" height="24" alt="MEDLab" style="display:block;border:0;width:98px;height:24px;margin:0 0 12px;" />
              <p style="${SMALL_TEXT}margin:0 0 12px;">${escapeHtml(copy.madeBy)}</p>
              <p style="${SMALL_TEXT}margin:0;">${mailLegalFooterHtml(origin)}</p>
            </div>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;

  return { subject: copy.subject, text, html };
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
