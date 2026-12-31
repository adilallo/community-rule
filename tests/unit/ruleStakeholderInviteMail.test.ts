import { afterEach, describe, expect, it, vi } from "vitest";
import {
  MAIL_MEDLAB_LOGO_PATH,
  RULE_STAKEHOLDER_INVITE_LOGO_PATH,
  buildRuleStakeholderInviteMail,
  ruleStakeholderInviteCopyUrl,
  stakeholderInviteReplyTo,
  type InviteAgreement,
} from "../../lib/server/ruleStakeholderInviteMail";

const VERIFY_URL =
  "https://communityrule.info/api/invites/rule-stakeholder/verify?token=abc";

const NOT_AGREED = { recorded: false, date: null, changed: false };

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
    expect(mail.subject).toBe("Read Juniper Street Food Share’s Rule");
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
      "This link is only for you. It works once. Anyone who opens it will be logged in as you, so do not forward this email. To read the Rule again, log in at communityrule.info with this address.",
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

  const intro = (agreement: InviteAgreement) => {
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
      { recorded: true, date: "25 April 2027", changed: false },
      "Your community agreed to it on 25 April 2027.",
    ],
    [
      "the typed day ends with a full stop and holds a line break",
      { recorded: true, date: "25 April\n2027. ", changed: false },
      "Your community agreed to it on 25 April 2027.",
    ],
    [
      "no day was typed",
      { recorded: true, date: null, changed: false },
      "Your community agreed to it.",
    ],
    [
      "the typed day is blank",
      { recorded: true, date: " . ", changed: false },
      "Your community agreed to it.",
    ],
    [
      "the Rule changed after that day",
      { recorded: true, date: "25 April 2027", changed: true },
      "It has changed since your community agreed to it on 25 April 2027.",
    ],
    [
      "the Rule changed and no day was typed",
      { recorded: true, date: null, changed: true },
      "It has changed since your community agreed to it.",
    ],
  ])("ends the intro with the agreement when %s", (_case, agreement, line) => {
    expect(intro(agreement)).toEqual({ html: line, text: line });
  });

  it("sends a typed day as plain text", () => {
    const { html, text } = intro({ recorded: true, date: "<b>May & June</b>", changed: false });
    expect(text).toBe("Your community agreed to it on <b>May & June</b>.");
    expect(html).toBe(
      "Your community agreed to it on &lt;b&gt;May &amp; June&lt;/b&gt;.",
    );
  });

  const build = (message?: string, document?: unknown) =>
    buildRuleStakeholderInviteMail({
      to: "rosa@example.org",
      verifyUrl: VERIFY_URL,
      origin: "https://communityrule.info",
      communityName: "Juniper Street Food Share",
      inviterEmail: "maya@example.org",
      agreement: NOT_AGREED,
      message,
      document,
    });

  it("says to reply or bring it to the next meeting, whatever an older Rule stored", () => {
    const words =
      "Reply to this email to tell maya@example.org or bring it to your next meeting.";
    const { html, text } = build(undefined, {
      sections: [],
      howToSuggestChanges: "Come to the Sunday meeting",
    });
    expect(text).toContain(`\nSomething does not fit? ${words}\n`);
    expect(html).toContain(
      `<strong style="color:#000000;">Something does not fit?</strong> ${words}</p>`,
    );
    expect(html + text).not.toContain("Sunday");
  });

  it("puts who wrote the message, then the message, under the first paragraph, once", () => {
    const { html, text } = build("We meet on Sunday.\nBring a chair.");
    const under = "Nobody has agreed to it yet.";
    expect(text).toContain(
      `${under}\n\nFrom maya@example.org\nWe meet on Sunday.\nBring a chair.\n\n`,
    );
    expect(
      html.split("We meet on Sunday.<br />Bring a chair.</p>"),
    ).toHaveLength(2);
    const at = [
      under,
      ">From maya@example.org</p>",
      "We meet on Sunday.",
      "Read the Rule</a>",
    ].map((part) => html.indexOf(part));
    expect(at).not.toContain(-1);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });

  it.each([[undefined], [""]])(
    "leaves no trace of a message for %j",
    (message) => {
      const { html, text } = build(message);
      expect(html).not.toContain("From ");
      expect(html).not.toMatch(/<p[^>]*>\s*<\/p>/);
      expect(html).not.toContain(
        "border-left:1px solid #000000;padding:0 0 0 16px",
      );
      expect(text).not.toContain("From ");
      expect(text).not.toContain("\n\n\n");
    },
  );

  it("shows typed code, links and header lines as text in the body only", () => {
    const typed =
      '<a href="https://x.test">Win</a> & $& https://x.test\nBcc: eve@example.net\nSubject: Won';
    const { html, text, subject, previewText } = build(typed);
    expect(text).toContain(`\n${typed}\n`);
    expect(html).toContain(
      "&lt;a href=&quot;https://x.test&quot;&gt;Win&lt;/a&gt; &amp; $&amp; https://x.test<br />Bcc: eve@example.net<br />Subject: Won</p>",
    );
    expect(html).not.toContain('href="https://x.test"');
    expect(subject + previewText).not.toMatch(/x\.test|eve@example\.net|Won/);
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
      /<h1[^>]*>Read Juniper Street Food Share’s Rule<\/h1>/,
    );
  });
});
