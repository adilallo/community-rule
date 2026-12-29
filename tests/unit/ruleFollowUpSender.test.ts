import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const sendMail = vi.hoisted(() => vi.fn());
vi.mock("nodemailer", () => ({
  default: { createTransport: () => ({ sendMail }) },
}));

import {
  sendRuleFollowUpEmail,
  sendWorkshopInquiryConfirmation,
} from "../../lib/server/mail";

const mail = {
  to: "pen@example.org",
  origin: "https://communityrule.example",
  communityName: "Juniper Street Food Share",
  pdfUrl: "https://communityrule.example/api/rules/r1/export/pdf?t=tok",
  markdownUrl: "https://communityrule.example/api/rules/r1/export/md?t=tok",
  invited: true,
  linkOn: false,
  late: false,
};

const workshopMail = {
  to: "pen@example.org",
  largeOrganization: false,
  schedulingUrl: "",
  organizationName: "Northside Credit Union",
  origin: "https://communityrule.example",
};

describe.each([
  ["the 48-hour mail", () => sendRuleFollowUpEmail(mail)],
  [
    "the reply to a workshop form",
    () => sendWorkshopInquiryConfirmation(workshopMail),
  ],
])("the sender of %s", (_name, send) => {
  beforeEach(() => {
    sendMail.mockReset().mockResolvedValue(undefined);
    vi.stubEnv("CLOUDRON_MAIL_SMTP_SERVER", "127.0.0.1");
    vi.stubEnv("CLOUDRON_MAIL_SMTP_PORT", "2525");
    vi.stubEnv("SMTP_FROM", "CommunityRule <app@example.org>");
  });

  afterEach(() => vi.unstubAllEnvs());

  it("comes from and takes replies at RULE_FOLLOW_UP_FROM", async () => {
    vi.stubEnv("RULE_FOLLOW_UP_FROM", "hello@example.org");
    await send();
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "pen@example.org",
        from: "CommunityRule <hello@example.org>",
        replyTo: "CommunityRule <hello@example.org>",
      }),
    );
  });

  it.each(["", "  "])(
    "keeps the usual sender and no reply address when it is %j",
    async (value) => {
      vi.stubEnv("RULE_FOLLOW_UP_FROM", value);
      await send();
      const sent = sendMail.mock.calls[0][0];
      expect(sent.from).toBe("CommunityRule <app@example.org>");
      expect(sent.replyTo).toBeUndefined();
    },
  );
});
