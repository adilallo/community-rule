import { ASSETS, getAssetPath } from "../assetUtils";
import { communityPossessive } from "../create/ruleInviteCardMeta";
import { isPageEnabled } from "../pageSwitches";
import { mailLegalFooterHtml, mailLegalFooterUrls } from "./mailLegalFooter";
import { MAIL_PHONE_STYLE } from "./mailPhoneStyle";
import {
  MAIL_MADE_BY,
  MAIL_MEDLAB_LOGO_PATH,
} from "./ruleStakeholderInviteMail";

export const RULE_FOLLOW_UP_LOGO_PATH = getAssetPath(ASSETS.LOGO_MARK);

export type RuleFollowUpMailInput = {
  to: string;
  origin: string;
  communityName: string;
  pdfUrl: string;
  markdownUrl: string;
  /** Whether anyone was invited to read the Rule. */
  invited: boolean;
  /** Whether a link anyone can open is on. */
  linkOn: boolean;
  /** Sent so long after the Rule was finished that "two days ago" is untrue. */
  late: boolean;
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

const SIGN_OFF = "The CommunityRule Creative Team";

type Link = { label: string; url: string };
type Line = (string | Link)[];

type FollowUpVersion = {
  subject: string;
  previewText: string;
  heading: string;
  intro: string;
  button: Link;
  linkNote: Line;
  leadIns: Line[];
};

type FollowUpLinks = { origin: string; pdfUrl: string; markdownUrl: string };

function finishedLine(communityName: string, late: boolean): string {
  return `You finished a sketch of the Rule for ${communityName}${late ? "" : " two days ago"}.`;
}

const SEVEN_DAYS_PREVIEW = "Give them at least seven days to object.";

function invitedVersion(
  { communityName, late }: RuleFollowUpMailInput,
  { origin, pdfUrl, markdownUrl }: FollowUpLinks,
): FollowUpVersion {
  const host = originHost(origin);
  return {
    subject: `Has every member read ${communityPossessive(communityName)} Rule?`,
    previewText: SEVEN_DAYS_PREVIEW,
    heading: "Ask every member to read your Rule",
    intro: `${finishedLine(communityName, late)} The people you invited can read it.`,
    button: { label: "Download the PDF", url: pdfUrl },
    linkNote: [
      "Or ",
      { label: "download Markdown", url: markdownUrl },
      ", a plain text file for a wiki or a code repository.",
    ],
    leadIns: [
      [
        "Give every member at least seven days to object before you call it agreed. If anything already looks wrong, open the Rule and choose Edit. It is easier to fix today than in a year.",
      ],
      [
        "Your Rule only helps if people can find it. Put it in the doc new members read, pin it in the group chat or print it for the wall where you meet.",
      ],
      // The kit page is the only place that lists office hours.
      ...(isPageEnabled("kit")
        ? [
            [
              "Bring it to office hours if you want someone to read it with you. You do not need to sign up. The next one is listed at ",
              { label: `${host}/kit`, url: `${origin}/kit` },
              ".",
            ],
          ]
        : []),
      [
        `Which two communities should hear about CommunityRule next? Send them to ${host} or tell us through Ask an organizer.`,
      ],
    ],
  };
}

function notInvitedVersion(
  { communityName, late, linkOn }: RuleFollowUpMailInput,
  { origin, pdfUrl, markdownUrl }: FollowUpLinks,
): FollowUpVersion {
  const hasKit = isPageEnabled("kit");
  return {
    subject: `Has anyone else read ${communityPossessive(communityName)} Rule?`,
    previewText: linkOn ? SEVEN_DAYS_PREVIEW : "Right now only you can see it.",
    heading: "Invite your members",
    intro: `${finishedLine(communityName, late)}${linkOn ? "" : " So far only you can read it."}`,
    // The invite page needs a Rule loaded in the browser first, which only
    // Profile does, so the button cannot open that page directly.
    button: { label: "Invite your members", url: `${origin}/profile` },
    linkNote: [
      ...(hasKit
        ? ["Or ", { label: "get the kit", url: `${origin}/kit` }, ", "]
        : ["You can also "]),
      { label: "download the PDF", url: pdfUrl },
      " or ",
      { label: "download Markdown", url: markdownUrl },
      ".",
    ],
    leadIns: [
      [
        `A Rule one person wrote is a draft. Invite your members to read it and give them at least seven days to object before you call it agreed. Each person gets a private link.${linkOn ? "" : " Nobody else can read it unless you turn on a link."}`,
      ],
      [
        `Not ready to send it? Bring it to a meeting first.${hasKit ? " The kit is free for volunteer-run groups. Any member can run it." : ""}`,
      ],
    ],
  };
}

export function buildRuleFollowUpMail(
  input: RuleFollowUpMailInput,
): RuleFollowUpMailContent {
  const communityName = input.communityName.trim() || "A community";
  const origin = input.origin.replace(/\/$/, "");
  const links: FollowUpLinks = {
    origin,
    pdfUrl: input.pdfUrl,
    markdownUrl: input.markdownUrl,
  };
  const buildVersion = input.invited ? invitedVersion : notInvitedVersion;
  const version = buildVersion({ ...input, communityName }, links);
  const why = `We will not send another reminder about this Rule. You got this email because you finished a Rule at ${originHost(origin)}.`;
  const { aboutUrl, privacyUrl } = mailLegalFooterUrls(origin);
  const { subject, previewText } = version;

  const text = [
    version.heading,
    "",
    version.intro,
    "",
    version.button.label,
    version.button.url,
    "",
    lineText(version.linkNote),
    ...version.linkNote
      .filter((part) => typeof part !== "string")
      .map(
        ({ label, url }) => `${label[0].toUpperCase()}${label.slice(1)} ${url}`,
      ),
    "",
    ...version.leadIns.flatMap((leadIn) => [lineText(leadIn), ""]),
    SIGN_OFF,
    "",
    why,
    "",
    MAIL_MADE_BY,
    ...(privacyUrl ? [`Privacy ${privacyUrl}`] : []),
    `About CommunityRule ${aboutUrl}`,
  ].join("\n");

  const leadInsHtml = version.leadIns
    .map(
      (leadIn) =>
        `<p style="margin:0 0 20px;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:24px;color:#303030;">${lineHtml(leadIn)}</p>`,
    )
    .join("\n            ");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtml(subject)}</title>
${MAIL_PHONE_STYLE}
</head>
<body style="margin:0;padding:0;background:#e4e4e4;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escapeHtml(previewText)}</div>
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
                  <img src="${escapeHtml(`${origin}${RULE_FOLLOW_UP_LOGO_PATH}`)}" width="27" height="27" alt="" style="display:block;border:0;width:27px;height:27px;" />
                </td>
              </tr>
            </table>
          </td>
        </tr>
        <tr>
          <td class="mail-side" style="padding:40px 32px 56px;">
            <h1 class="mail-heading" style="margin:0 0 16px;font-family:'Bricolage Grotesque',Arial,sans-serif;font-size:36px;line-height:44px;font-weight:700;color:#000000;">${escapeHtml(version.heading)}</h1>
            <p style="margin:0 0 32px;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:24px;color:#303030;">${escapeHtml(version.intro)}</p>
            <p style="margin:0 0 16px;">
              <a href="${escapeHtml(version.button.url)}" class="mail-button" style="display:inline-block;background:#141414;color:#ffffff;font-family:Inter,Arial,sans-serif;font-size:16px;line-height:20px;font-weight:500;text-decoration:none;border-radius:9999px;padding:12px 16px;">${version.button.label}</a>
            </p>
            <p style="margin:0 0 32px;font-family:Inter,Arial,sans-serif;font-size:14px;line-height:20px;color:#464646;">
              ${lineHtml(version.linkNote)}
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

function lineText(line: Line): string {
  return line
    .map((part) => (typeof part === "string" ? part : part.label))
    .join("");
}

function lineHtml(line: Line): string {
  return line
    .map((part) =>
      typeof part === "string"
        ? escapeHtml(part)
        : `<a href="${escapeHtml(part.url)}" style="color:#000000;text-decoration:underline;">${escapeHtml(part.label)}</a>`,
    )
    .join("");
}
