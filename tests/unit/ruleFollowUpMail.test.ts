import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildRuleFollowUpMail,
  type RuleFollowUpMailInput,
} from "../../lib/server/ruleFollowUpMail";

const PDF_URL = "https://communityrule.info/api/rules/r1/export/pdf?t=tok";
const MARKDOWN_URL = "https://communityrule.info/api/rules/r1/export/md?t=tok";

function build(
  invited: boolean,
  overrides: Partial<RuleFollowUpMailInput> = {},
) {
  return buildRuleFollowUpMail({
    to: "maya@example.org",
    origin: "https://communityrule.info",
    communityName: "Juniper Street Food Share",
    pdfUrl: PDF_URL,
    markdownUrl: MARKDOWN_URL,
    invited,
    linkOn: false,
    late: false,
    ...overrides,
  });
}

function htmlText(html: string): string {
  return html
    .slice(html.indexOf("<h1"))
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .replace(/ ([.,])/g, "$1");
}

const INVITED_LINES = [
  "Ask every member to read your Rule",
  "You finished a sketch of the Rule for Juniper Street Food Share two days ago. The people you invited can read it.",
  "Or download Markdown, a plain text file for a wiki or a code repository.",
  "Give every member at least seven days to object before you call it agreed. If anything already looks wrong, open the Rule and choose Edit. It is easier to fix today than in a year.",
  "Your Rule only helps if people can find it. Put it in the doc new members read, pin it in the group chat or print it for the wall where you meet.",
  "Bring it to office hours if you want someone to read it with you. You do not need to sign up. The next one is listed at communityrule.info/kit.",
  "Which two communities should hear about CommunityRule next? Send them to communityrule.info or tell us through Ask an organizer.",
];

const NOT_INVITED_LINES = [
  "Invite your members",
  "You finished a sketch of the Rule for Juniper Street Food Share two days ago. So far only you can read it.",
  "Or get the kit, download the PDF or download Markdown.",
  "A Rule one person wrote is a draft. Invite your members to read it and give them at least seven days to object before you call it agreed. Each person gets a private link. Nobody else can read it unless you turn on a link.",
  "Not ready to send it? Bring it to a meeting first. The kit is free for volunteer-run groups. Any member can run it.",
];

const SHARED_LINES = [
  "The CommunityRule Creative Team",
  "We will not send another reminder about this Rule. You got this email because you finished a Rule at communityrule.info.",
  "CommunityRule is made by the Media Economies Design Lab at the University of Colorado Boulder. 1511 University Ave, Boulder, CO 80309",
];

afterEach(() => vi.unstubAllEnvs());

describe("buildRuleFollowUpMail", () => {
  it("asks for a read by every member when people were invited", () => {
    const mail = build(true);

    expect(mail.subject).toBe(
      "Has every member read Juniper Street Food Share’s Rule?",
    );
    expect(mail.previewText).toBe("Give them at least seven days to object.");
    for (const body of [mail.text, htmlText(mail.html)]) {
      for (const line of INVITED_LINES) expect(body).toContain(line);
      expect(body).not.toContain("Invite your members");
    }
    expect(mail.html).toMatch(
      /href="[^"]*\/export\/pdf\?t=tok"[^>]*>Download the PDF<\/a>/,
    );
  });

  it("leads with inviting members when nobody was invited", () => {
    const mail = build(false);

    expect(mail.subject).toBe(
      "Has anyone else read Juniper Street Food Share’s Rule?",
    );
    expect(mail.previewText).toBe("Right now only you can see it.");
    for (const body of [mail.text, htmlText(mail.html)]) {
      for (const line of NOT_INVITED_LINES) expect(body).toContain(line);
      expect(body).not.toContain("The people you invited");
      expect(body).not.toContain("office hours");
    }
    expect(mail.text).toContain(
      "Invite your members\nhttps://communityrule.info/profile",
    );
    expect(mail.html).toMatch(
      /href="https:\/\/communityrule\.info\/profile"[^>]*>Invite your members<\/a>/,
    );
    expect(mail.html).toContain('href="https://communityrule.info/kit"');
  });

  it("does not say only the owner can read it when a link is on", () => {
    const mail = build(false, { linkOn: true });

    expect(mail.previewText).toBe("Give them at least seven days to object.");
    expect(mail.subject).toBe(
      "Has anyone else read Juniper Street Food Share’s Rule?",
    );
    expect(mail.text).toContain(
      "for Juniper Street Food Share two days ago.\n\nInvite your members\n",
    );
    expect(mail.text).toContain(
      "Each person gets a private link.\n\nNot ready to send it?",
    );
    expect(mail.html).toContain("Each person gets a private link.</p>");
    for (const body of [mail.text, mail.html]) {
      expect(body).not.toMatch(/only you can|nobody else/i);
    }
  });

  it("names no number of days when the mail is late", () => {
    const start =
      "You finished a sketch of the Rule for Juniper Street Food Share.";
    for (const [mail, intro] of [
      [
        build(true, { late: true }),
        `${start} The people you invited can read it.`,
      ],
      [build(false, { late: true }), `${start} So far only you can read it.`],
      [build(false, { late: true, linkOn: true }), start],
    ] as const) {
      expect(mail.text).toContain(`\n\n${intro}\n\n`);
      expect(mail.html).toContain(`>${intro}</p>`);
      expect(mail.html).not.toContain("two days ago");
    }
  });

  it.each([true, false])(
    "carries both downloads and the shared lines with invited %s",
    (invited) => {
      const mail = build(invited);

      for (const line of SHARED_LINES) {
        expect(htmlText(mail.html)).toContain(line);
      }
      for (const line of SHARED_LINES) expect(mail.text).toContain(line);
      expect(mail.text).toContain(PDF_URL);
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

  it("names the privacy page Privacy", () => {
    vi.stubEnv("ENABLE_PRIVACY_POLICY", "true");
    expect(build(false).html).toContain(">Privacy</a>");
    expect(build(false).text).toContain(
      "\nPrivacy https://communityrule.info/privacy\n",
    );
  });

  it("does not name the kit while that page is off", () => {
    vi.stubEnv("ENABLE_KIT", "");
    const invited = build(true);
    const alone = build(false);
    for (const mail of [invited, alone]) {
      for (const body of [mail.text, mail.html]) {
        expect(body).not.toMatch(/\bkit\b|office hours/i);
      }
    }
    for (const body of [invited.text, htmlText(invited.html)]) {
      for (const line of INVITED_LINES.filter((l) => !l.includes("/kit"))) {
        expect(body).toContain(line);
      }
    }
    for (const body of [alone.text, htmlText(alone.html)]) {
      expect(body).toContain(
        "You can also download the PDF or download Markdown.",
      );
      expect(body).toMatch(
        /Not ready to send it\? Bring it to a meeting first\.\s/,
      );
    }
  });

  it("escapes the community's name", () => {
    const mail = build(true, { communityName: "<b>Juniper</b>" });
    expect(mail.html).not.toContain("<b>Juniper</b>");
    expect(mail.html).toContain("&lt;b&gt;Juniper&lt;/b&gt;");
  });
});
