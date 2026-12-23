import { describe, expect, it } from "vitest";
import { buildRuleFollowUpMail } from "../../lib/server/ruleFollowUpMail";

describe("buildRuleFollowUpMail", () => {
  const mail = buildRuleFollowUpMail({
    to: "pen@example.com",
    origin: "https://communityrule.info",
    communityName: "Juniper Street Food Share",
    pdfUrl: "https://communityrule.info/api/rules/r1/export/pdf?t=tok",
    markdownUrl: "https://communityrule.info/api/rules/r1/export/md?t=tok",
  });

  it("uses the drawn subject, PDF button, RULE.md link, and kit pointer", () => {
    expect(mail.subject).toBe(
      "Juniper Street Food Share’s Rule, ready to print",
    );
    expect(mail.previewText).toContain("ready to print");
    expect(mail.text).toContain("Download the PDF");
    expect(mail.text).toContain(
      "https://communityrule.info/api/rules/r1/export/pdf?t=tok",
    );
    expect(mail.text).toContain("RULE.md");
    expect(mail.text).toContain("communityrule.info/kit");
    expect(mail.html).toContain("Download the PDF");
    expect(mail.html).toContain("RULE.md");
    expect(mail.html).toContain("/kit");
    expect(mail.html).toContain(">Privacy policy</a>");
    expect(mail.html).not.toMatch(/tracking pixel|1x1/i);
  });

  it("does not invent a first name", () => {
    expect(mail.html).not.toContain("Hi Maya");
    expect(mail.text).not.toContain("Hi Maya");
  });
});
