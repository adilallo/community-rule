import { ASSETS, getAssetPath } from "../assetUtils";
import { communityPossessive } from "../create/ruleInviteCardMeta";
import { mailLegalFooterHtml, mailLegalFooterUrls } from "./mailLegalFooter";
import { MAIL_MADE_BY, MAIL_MEDLAB_LOGO_PATH } from "./ruleStakeholderInviteMail";

export const RULE_FOLLOW_UP_LOGO_PATH = getAssetPath(ASSETS.LOGO_MARK);

export type RuleFollowUpMailInput = {
  to: string;
  origin: string;
  communityName: string;
  pdfUrl: string;
  markdownUrl: string;
  /** Whether anyone was invited to read the Rule. */
  invited: boolean;
};

export type RuleFollowUpMailContent = {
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

const EDIT_LINE =
  "Change anything that already reads wrong. Open the Rule and choose Edit. It is easier to fix today than in a year.";
const PDF_LABEL = "Download the PDF";
const SIGN_OFF = "The CommunityRule Creative Team";

type Link = { label: string; url: string };

type FollowUpVersion = {
  subject: string;
  previewText: string;
  heading: string;
  intro: string;
  button: Link;
  /** Second link under the button. */
  pdfLink?: Link;
  leadIns: string[];
};

function invitedVersion(
  communityName: string,
  pdfUrl: string,
): FollowUpVersion {
  return {
    subject: `Has every member read ${communityPossessive(communityName)} Rule?`,
    previewText: "Give them at least seven days to object.",
    heading: "Ask every member to read your Rule",
    intro: `You finished a sketch of the Rule for ${communityName} two days ago. The people you invited can read it.`,
    button: { label: PDF_LABEL, url: pdfUrl },
    leadIns: [
      `Give every member at least seven days to object before you call it agreed. ${EDIT_LINE}`,
      "A Rule works when people can find it. Put it in the doc new members read, pin it in the group chat or print it for the wall where you meet.",
    ],
  };
}

function notInvitedVersion(
  communityName: string,
  pdfUrl: string,
  origin: string,
): FollowUpVersion {
  return {
    subject: `${communityPossessive(communityName)} Rule, ready to print`,
    previewText:
      "Each person gets a private link. Nobody else can read it unless you turn on a link.",
    heading: "Invite your members when it reads right",
    intro: `You finished a sketch of the Rule for ${communityName} two days ago. Each person gets a private link. Nobody else can read it unless you turn on a link.`,
    // The invite page needs a Rule loaded in the browser first, which only
    // Profile does, so the button cannot open that page directly.
    button: { label: "Invite your members", url: `${origin}/profile` },
    pdfLink: { label: PDF_LABEL, url: pdfUrl },
    leadIns: [
      EDIT_LINE,
      "The kit is free for volunteer-run groups. Any member can run it.",
    ],
  };
}

export function buildRuleFollowUpMail(
  input: RuleFollowUpMailInput,
): RuleFollowUpMailContent {
  const communityName = input.communityName.trim() || "A community";
  const origin = input.origin.replace(/\/$/, "");
  const host = originHost(origin);
  const version = input.invited
    ? invitedVersion(communityName, input.pdfUrl)
    : notInvitedVersion(communityName, input.pdfUrl, origin);
  const officeHours =
    "Bring it to office hours if you want a second read. You do not need to sign up. The next one is listed at ";
  const kit: Link = { label: `${host}/kit`, url: `${origin}/kit` };
  const nextCommunities = `Which two communities should hear about CommunityRule next? Send them to ${host} or tell us through Ask an organizer.`;
  const why = `We will not send another reminder about this Rule. You got it because you finished a Rule at ${host}.`;
  const { aboutUrl, privacyUrl } = mailLegalFooterUrls(origin);
  const { subject, previewText, pdfLink } = version;

  const text = [
    version.heading,
    "",
    version.intro,
    "",
    version.button.label,
    version.button.url,
    "",
    ...(pdfLink ? [pdfLink.label, pdfLink.url, ""] : []),
    "Or download Markdown for a wiki or a repository.",
    input.markdownUrl,
    "",
    ...version.leadIns.flatMap((leadIn) => [leadIn, ""]),
    `${officeHours}${kit.label}.`,
    "",
    nextCommunities,
    "",
    SIGN_OFF,
    "",
    why,
    "",
    MAIL_MADE_BY,
    ...(privacyUrl ? [`Privacy policy ${privacyUrl}`] : []),
    `About CommunityRule ${aboutUrl}`,
  ].join("\n");

  const leadInsHtml = [
    ...version.leadIns.map(escapeHtml),
    `${escapeHtml(officeHours)}${linkHtml(kit)}.`,
    escapeHtml(nextCommunities),
  ]
    .map(
      (leadIn) =>
        `<p style="margin:0 0 20px;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:24px;color:#303030;">${leadIn}</p>`,
    )
    .join("\n            ");
  const markdownHtml = `Or download ${linkHtml({ label: "Markdown", url: input.markdownUrl })} for a wiki or a repository.`;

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
            <h1 style="margin:0 0 16px;font-family:'Bricolage Grotesque',Arial,sans-serif;font-size:36px;line-height:44px;font-weight:700;color:#000000;">${escapeHtml(version.heading)}</h1>
            <p style="margin:0 0 32px;font-family:Inter,Arial,sans-serif;font-size:18px;line-height:24px;color:#303030;">${escapeHtml(version.intro)}</p>
            <p style="margin:0 0 16px;">
              <a href="${escapeHtml(version.button.url)}" style="display:inline-block;background:#141414;color:#ffffff;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:20px;font-weight:500;text-decoration:none;border-radius:9999px;padding:12px 16px;">${version.button.label}</a>
            </p>
            <p style="margin:0 0 32px;font-family:Inter,Arial,sans-serif;font-size:14px;line-height:20px;color:#464646;">
              ${pdfLink ? `${linkHtml(pdfLink)}<br />` : ""}${markdownHtml}
            </p>
            <div style="height:1px;background:#e4e4e4;margin:0 0 32px;"></div>
            ${leadInsHtml}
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

function linkHtml({ label, url }: Link): string {
  return `<a href="${escapeHtml(url)}" style="color:#000000;text-decoration:underline;">${escapeHtml(label)}</a>`;
}
