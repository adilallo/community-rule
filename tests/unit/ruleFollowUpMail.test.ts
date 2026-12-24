import { describe, expect, it } from "vitest";
import { buildRuleFollowUpMail } from "../../lib/server/ruleFollowUpMail";

const PDF_URL = "https://communityrule.info/api/rules/r1/export/pdf?t=tok";
const MARKDOWN_URL = "https://communityrule.info/api/rules/r1/export/md?t=tok";

function build(invited: boolean, communityName = "Juniper Street Food Share") {
  return buildRuleFollowUpMail({
    to: "maya@example.org",
    origin: "https://communityrule.info",
    communityName,
    pdfUrl: PDF_URL,
    markdownUrl: MARKDOWN_URL,
    invited,
  });
}

function htmlText(html: string): string {
  return html
    .slice(html.indexOf("<h1"))
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ \./g, ".");
}

const SHARED_LINES = [
  "Or download Markdown for a wiki or a repository.",
  "Change anything that already reads wrong. Open the Rule and choose Edit. It is easier to fix today than in a year.",
  "Bring it to office hours if you want a second read. You do not need to sign up. The next one is listed at communityrule.info/kit.",
  "Which two communities should hear about CommunityRule next? Send them to communityrule.info or tell us through Ask an organizer.",
  "The CommunityRule Creative Team",
  "We will not send another reminder about this Rule. You got it because you finished a Rule at communityrule.info.",
  "CommunityRule is made by the Media Economies Design Lab at the University of Colorado Boulder. 1511 University Ave, Boulder, CO 80309",
];

describe("buildRuleFollowUpMail", () => {
  it("asks for a read by every member when people were invited", () => {
    const mail = build(true);

    expect(mail.subject).toBe(
      "Has every member read Juniper Street Food Share’s Rule?",
    );
    expect(mail.previewText).toBe("Give them at least seven days to object.");
    for (const body of [mail.text, htmlText(mail.html)]) {
      expect(body).toContain("Ask every member to read your Rule");
      expect(body).toContain(
        "You finished a sketch of the Rule for Juniper Street Food Share two days ago. The people you invited can read it.",
      );
      expect(body).toContain(
        "Give every member at least seven days to object before you call it agreed.",
      );
      expect(body).toContain(
        "A Rule works when people can find it. Put it in the doc new members read, pin it in the group chat or print it for the wall where you meet.",
      );
      expect(body).not.toContain("Invite your members");
    }
  });

  it("leads with inviting members when nobody was invited", () => {
    const mail = build(false);

    for (const body of [mail.text, htmlText(mail.html)]) {
      expect(body).toContain("Invite your members when it reads right");
      expect(body).toContain(
        "Each person gets a private link. Nobody else can read it unless you turn on a link.",
      );
      expect(body).toContain(
        "The kit is free for volunteer-run groups. Any member can run it.",
      );
      expect(body).not.toContain("The people you invited");
    }
    expect(mail.text).toContain(
      "Invite your members\nhttps://communityrule.info/profile",
    );
    expect(mail.html).toMatch(
      /href="https:\/\/communityrule\.info\/profile"[^>]*>Invite your members<\/a>/,
    );
  });

  it.each([true, false])(
    "carries both downloads and the shared lines with invited %s",
    (invited) => {
      const mail = build(invited);

      for (const line of SHARED_LINES) {
        expect(htmlText(mail.html)).toContain(line);
      }
      const plain = mail.text.replace(/\n+/g, " ");
      for (const line of SHARED_LINES) expect(plain).toContain(line);
      expect(mail.text).toContain(`Download the PDF\n${PDF_URL}`);
      expect(mail.text).toContain(MARKDOWN_URL);
      expect(mail.html).toContain(`href="${PDF_URL}"`);
      expect(mail.html).toContain(`href="${MARKDOWN_URL}"`);
      expect(mail.html).toContain(
        'src="https://communityrule.info/assets/logos/medlab.png"',
      );
      expect(mail.html).toContain(">About CommunityRule</a>");
    },
  );

  it.each([true, false])(
    "greets nobody, names no day or time and tracks nothing with invited %s",
    (invited) => {
      const mail = build(invited);

      expect(mail.text).not.toMatch(/\b(Hi|Hello|Dear)\b/);
      expect(mail.text).not.toMatch(/(Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day/);
      expect(mail.html.match(/<img /g)).toHaveLength(2);
    },
  );

  it("escapes the community's name", () => {
    const mail = build(true, "<b>Juniper</b>");
    expect(mail.html).not.toContain("<b>Juniper</b>");
    expect(mail.html).toContain("&lt;b&gt;Juniper&lt;/b&gt;");
  });
});
