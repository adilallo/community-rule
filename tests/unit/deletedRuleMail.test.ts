import { describe, expect, it } from "vitest";
import { buildDeletedRuleMail } from "../../lib/server/deletedRuleMail";

const PDF_URL = "https://communityrule.info/api/deleted-rules/copy-1?t=tok";

function build(communityName = "Juniper Street Food Share") {
  return buildDeletedRuleMail({
    origin: "https://communityrule.info",
    communityName,
    pdfUrl: PDF_URL,
  });
}

function htmlText(html: string): string {
  return html
    .slice(html.indexOf("<h1"))
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ([.,])/g, "$1");
}

const LINES = [
  "Keep your copy of this Rule",
  "The person who made the Rule of Juniper Street Food Share is deleting it, so you can no longer read it on communityrule.info. Your copy is attached.",
  "Download the PDF",
  "This link works for 30 days. Then we delete the PDF, so save the attached one.",
  "The CommunityRule Creative Team",
  "You got this because someone invited you to read this Rule at communityrule.info.",
  "CommunityRule is made by the Media Economies Design Lab at the University of Colorado Boulder. 1511 University Ave, Boulder, CO 80309",
];

describe("buildDeletedRuleMail", () => {
  it("says the same in both versions and links the PDF", () => {
    const mail = build();

    expect(mail.subject).toBe(
      "Your copy of Juniper Street Food Share’s Rule",
    );
    expect(mail.previewText).toBe("The PDF is attached.");
    for (const body of [mail.text, htmlText(mail.html)]) {
      for (const line of LINES) expect(body).toContain(line);
    }
    expect(mail.text).toContain(`Download the PDF\n${PDF_URL}`);
    expect(mail.html).toContain(`href="${PDF_URL}"`);
  });

  it("does not say the Rule is gone, because the mail leaves first", () => {
    const { subject, text } = build();
    expect(`${subject} ${text}`).not.toMatch(/was deleted|has been deleted/i);
  });

  it("shows a community's name as text, never as markup", () => {
    const mail = build("<b>Wrens & Co</b>");
    expect(mail.html).toContain("&lt;b&gt;Wrens &amp; Co&lt;/b&gt;");
    expect(mail.html).not.toContain("<b>");
  });
});
