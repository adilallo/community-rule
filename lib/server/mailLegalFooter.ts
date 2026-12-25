import { privacyPolicyUrl } from "../privacyPolicyEnabled";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function mailLegalFooterUrls(origin: string): {
  aboutUrl: string;
  privacyUrl: string | null;
} {
  const base = origin.replace(/\/$/, "");
  return {
    aboutUrl: `${base}/about`,
    privacyUrl: privacyPolicyUrl(base),
  };
}

/** HTML Privacy + About links. Omits Privacy while the policy flag is off. */
export function mailLegalFooterHtml(
  origin: string,
  privacyLabel = "Privacy",
): string {
  const { aboutUrl, privacyUrl } = mailLegalFooterUrls(origin);
  const about = `<a href="${escapeHtml(aboutUrl)}" style="color:#464646;text-decoration:underline;">About CommunityRule</a>`;
  if (!privacyUrl) return about;
  return `<a href="${escapeHtml(privacyUrl)}" style="color:#464646;text-decoration:underline;">${escapeHtml(privacyLabel)}</a>
                &nbsp;&nbsp;
                ${about}`;
}
