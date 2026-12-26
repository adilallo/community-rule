import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MAIL_MEDLAB_LOGO_PATH,
  RULE_STAKEHOLDER_INVITE_LOGO_PATH,
  buildRuleStakeholderInviteMail,
  ruleStakeholderInviteCopyUrl,
  stakeholderInviteReplyTo,
} from "../../lib/server/ruleStakeholderInviteMail";

const VERIFY_URL =
  "https://communityrule.info/api/invites/rule-stakeholder/verify?token=abc";

const NOT_AGREED = { recorded: false, date: null };

describe("stakeholder invite reply address", () => {
  it("uses a mailbox as Reply-To and keeps a missing address out of the header", () => {
    expect(stakeholderInviteReplyTo("  Maya@Example.org ")).toBe(
      "maya@example.org",
    );
    expect(stakeholderInviteReplyTo("CommunityRule")).toBe(undefined);
  });
});

describe("ruleStakeholderInviteCopyUrl", () => {
  it("adds copy=1 to the invitation link", () => {
    expect(ruleStakeholderInviteCopyUrl(VERIFY_URL)).toBe(
      `${VERIFY_URL}&copy=1`,
    );
  });
});

describe("buildRuleStakeholderInviteMail", () => {
  afterEach(() => vi.unstubAllEnvs());

  const mail = buildRuleStakeholderInviteMail({
    to: "rosa@example.org",
    verifyUrl: VERIFY_URL,
    origin: "https://communityrule.info",
    communityName: "Juniper Street Food Share",
    inviterEmail: "maya@example.org",
    agreement: NOT_AGREED,
    summary:
      "A food share that runs every Sunday on Juniper Street. Volunteers collect surplus from two grocers and a farm stand and share it with neighbors.",
    document: {
      sections: [
        {
          categoryName: "Values",
          entries: [
            { title: "Care", body: "We care." },
            { title: "Share", body: "We share." },
            { title: "Listen", body: "We listen." },
          ],
        },
        {
          categoryName: "Communication",
          entries: Array.from({ length: 6 }, (_, i) => ({
            title: `Card ${i + 1}`,
            body: "Body",
          })),
        },
      ],
    },
  });

  it("uses the launch subject, preview, and privacy line", () => {
    expect(mail.subject).toBe(
      "Read the Rule of Juniper Street Food Share",
    );
    expect(mail.previewText).toBe(
      "It covers how the community talks, who belongs, how it decides and what happens when people disagree.",
    );
    expect(mail.text).toContain(
      "Every Rule starts private. Only the people Juniper Street Food Share invites can read it until the person who made it turns on a link that anyone can open. A Rule is public and featured only when a community asks us in writing.",
    );
    expect(mail.html).toContain("Every Rule starts private.");
  });

  it("names the inviter by email and points replies at that address in copy", () => {
    const intro =
      "maya@example.org invited you. This Rule sets out how the community talks, who belongs, how it decides and what happens when people disagree.";
    expect(mail.text).toContain(intro);
    expect(mail.html).toContain(intro);
    expect(mail.html).not.toContain("Maya Ortiz");
  });

  it("includes read and copy links, footer, and the 2x mark", () => {
    expect(mail.text).toContain(VERIFY_URL);
    expect(mail.text).toContain(`${VERIFY_URL}&copy=1`);
    expect(mail.html).toContain(`href="${VERIFY_URL}"`);
    expect(mail.html).toContain(`href="${VERIFY_URL}&amp;copy=1"`);
    expect(mail.html).toContain("Read the Rule");
    expect(mail.html).toContain("Make a copy");
    expect(mail.html).toContain("3 VALUES AND 6 AGREEMENTS");
    expect(mail.html).toContain("JS");
    expect(mail.html).toContain("#e4e4e4");
    expect(mail.html).toContain("font-size:14px;line-height:20px;color:#464646");
    expect(mail.html).toContain(
      `https://communityrule.info${RULE_STAKEHOLDER_INVITE_LOGO_PATH}`,
    );
    expect(mail.html).toContain("https://communityrule.info/privacy");
    expect(mail.html).toContain("https://communityrule.info/about");
  });

  it("carries the approved lead-ins and footer in the HTML and the plain text", () => {
    const visible = mail.html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ");
    for (const line of [
      "This link is only for you. It works once and logs in whoever opens it, so do not forward this email. To read the Rule again, log in at communityrule.info with this address.",
      "Writing a Rule for another community? Make a copy of this one and change what does not fit.",
      "You got this email because maya@example.org invited this address to read Juniper Street Food Share’s Rule. If you do not know the community, you can ignore this email.",
      "CommunityRule is made by the Media Economies Design Lab at the University of Colorado Boulder. 1511 University Ave, Boulder, CO 80309",
      "About CommunityRule",
    ]) {
      expect(mail.text).toContain(line);
      expect(visible).toContain(line);
    }
    const bold = [...mail.html.matchAll(/<strong[^>]*>([^<]*)</g)].map(
      ([, words]) => words,
    );
    expect(bold).toEqual([
      "Something does not fit?",
      "Every Rule starts private.",
      "Writing a Rule for another community?",
    ]);
    expect(mail.html).toContain(
      `https://communityrule.info${MAIL_MEDLAB_LOGO_PATH}`,
    );
    for (const part of [mail.text, visible]) {
      expect(part).not.toContain("Ask the community to invite");
      expect(part).not.toContain("sent the invitation");
    }
  });

  const intro = (agreement: { recorded: boolean; date: string | null }) => {
    const { html, text } = buildRuleStakeholderInviteMail({
      to: "rosa@example.org",
      verifyUrl: VERIFY_URL,
      origin: "https://communityrule.info",
      communityName: "Juniper Street Food Share",
      inviterEmail: "maya@example.org",
      agreement,
    });
    const after = (from: string) =>
      from
        .split("what happens when people disagree. ")[1]
        ?.split(/<\/p>|\n/)[0];
    return { html: after(html), text: after(text) };
  };

  it.each([
    [
      "nobody has agreed yet",
      NOT_AGREED,
      "This is a first version for your community to talk through. Nobody has agreed to it yet.",
    ],
    [
      "the community agreed on a day",
      { recorded: true, date: "25 April 2027" },
      "Your community agreed to it on 25 April 2027.",
    ],
    [
      "the typed day ends with a full stop and holds a line break",
      { recorded: true, date: "25 April\n2027. " },
      "Your community agreed to it on 25 April 2027.",
    ],
    [
      "no day was typed",
      { recorded: true, date: null },
      "Your community agreed to it.",
    ],
    [
      "the typed day is blank",
      { recorded: true, date: " . " },
      "Your community agreed to it.",
    ],
  ])("ends the intro with the agreement when %s", (_case, agreement, line) => {
    expect(intro(agreement)).toEqual({ html: line, text: line });
  });

  it("sends a typed day as plain text", () => {
    const { html, text } = intro({ recorded: true, date: "<b>May & June</b>" });
    expect(text).toBe("Your community agreed to it on <b>May & June</b>.");
    expect(html).toBe(
      "Your community agreed to it on &lt;b&gt;May &amp; June&lt;/b&gt;.",
    );
  });

  const suggestLine = (howToSuggestChanges?: string) => {
    const { html, text } = buildRuleStakeholderInviteMail({
      to: "rosa@example.org",
      verifyUrl: VERIFY_URL,
      origin: "https://communityrule.info",
      communityName: "Juniper Street Food Share",
      inviterEmail: "maya@example.org",
      agreement: NOT_AGREED,
      document: { sections: [], howToSuggestChanges },
    });
    const line = (from: string) =>
      from.split("\n").find((l) => l.includes("Something does not fit?"));
    return { html: line(html), text: line(text) };
  };

  it("says how to suggest changes in the owner's words", () => {
    const { html, text } = suggestLine("Come to the Sunday meeting");
    expect(text).toBe("Something does not fit? Come to the Sunday meeting.");
    expect(html).toContain(
      '<strong style="color:#000000;">Something does not fit?</strong> Come to the Sunday meeting.</p>',
    );
  });

  it.each([[undefined], ["  "]])("says the next meeting for %j", (words) => {
    const { html, text } = suggestLine(words);
    expect(text).toBe("Something does not fit? Bring it to the next meeting.");
    expect(html).toContain("</strong> Bring it to the next meeting.</p>");
  });

  it("sends typed tags and addresses as plain text", () => {
    const typed =
      'See <a href="https://x.test">this</a>\n& https://x.test $& "now"';
    const { html, text } = suggestLine(typed);
    expect(text).toBe(
      'Something does not fit? See <a href="https://x.test">this</a> & https://x.test $& "now".',
    );
    expect(html).toContain("See &lt;a href=");
    expect(html).toContain("&amp; https://x.test $&amp; ");
    expect(html).not.toContain("<a ");
  });

  it("names the privacy page Privacy", () => {
    vi.stubEnv("ENABLE_PRIVACY_POLICY", "true");
    const { html, text } = buildRuleStakeholderInviteMail({
      to: "rosa@example.org",
      verifyUrl: VERIFY_URL,
      origin: "https://communityrule.info",
      communityName: "Juniper Street Food Share",
      inviterEmail: "maya@example.org",
      agreement: NOT_AGREED,
    });
    expect(html).toContain(">Privacy</a>");
    expect(text).toContain("\nPrivacy https://communityrule.info/privacy\n");
  });

  it("heads the letter with its subject", () => {
    expect(mail.text.split("\n")[0]).toBe(mail.subject);
    expect(mail.html).toMatch(
      /<h1[^>]*>Read the Rule of Juniper Street Food Share<\/h1>/,
    );
  });
});
