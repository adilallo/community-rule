import { describe, expect, it } from "vitest";
import { buildMagicLinkMail } from "../../lib/server/magicLinkMail";
import { buildRuleFollowUpMail } from "../../lib/server/ruleFollowUpMail";
import { buildRuleStakeholderInviteMail } from "../../lib/server/ruleStakeholderInviteMail";
import { buildWorkshopConfirmationMail } from "../../lib/workshopSignupMail";

const ORIGIN = "https://communityrule.example";

const MAILS: [string, () => { html: string }][] = [
  [
    "invitation",
    () =>
      buildRuleStakeholderInviteMail({
        to: "rosa@example.org",
        verifyUrl: `${ORIGIN}/api/invites/rule-stakeholder/verify?token=abc`,
        origin: ORIGIN,
        communityName: "Juniper Street Food Share",
        inviterEmail: "maya@example.org",
        agreement: { recorded: false, date: null, changed: false },
      }),
  ],
  [
    "48-hour mail",
    () =>
      buildRuleFollowUpMail({
        to: "maya@example.org",
        origin: ORIGIN,
        communityName: "Juniper Street Food Share",
        pdfUrl: `${ORIGIN}/pdf`,
        markdownUrl: `${ORIGIN}/md`,
        invited: true,
        linkOn: false,
        late: false,
      }),
  ],
  [
    "reply to a workshop form",
    () =>
      buildWorkshopConfirmationMail({
        largeOrganization: true,
        schedulingUrl: "https://calendar.example/workshop",
        organizationName: "Northside Credit Union",
        origin: ORIGIN,
      }),
  ],
  [
    "login link",
    () =>
      buildMagicLinkMail({
        verifyUrl: `${ORIGIN}/login/confirm?token=abc`,
        origin: ORIGIN,
      }),
  ],
];

describe("the phone sizes of the branded emails", () => {
  it.each(MAILS)("reach every part of the %s", (_name, build) => {
    const { body, head } = new DOMParser().parseFromString(
      build().html,
      "text/html",
    );
    const css = head.querySelector("style")?.textContent ?? "";
    expect(css).toContain("@media only screen and (max-width:480px)");
    for (const name of ["mail-side", "mail-heading", "mail-button"]) {
      expect(css).toContain(`.${name} {`);
    }
    expect(body.querySelector("h1")?.className).toBe("mail-heading");
    expect(body.querySelectorAll("td.mail-side")).toHaveLength(2);
    expect(body.querySelectorAll("a.mail-button")).toHaveLength(1);
  });
});
