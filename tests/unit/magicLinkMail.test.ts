import { describe, expect, it } from "vitest";
import { MAGIC_LINK_TTL_MINUTES } from "../../lib/privacyRetention";
import {
  buildEmailChangeMail,
  buildMagicLinkMail,
  buildSaveProgressMail,
} from "../../lib/server/magicLinkMail";

const VERIFY_URL =
  "https://communityrule.info/api/auth/magic-link/verify?token=abc";

describe("buildMagicLinkMail", () => {
  const mail = buildMagicLinkMail({
    verifyUrl: VERIFY_URL,
    origin: "https://communityrule.info",
  });

  it("uses the drawn subject, once-and-minutes line, and log in button", () => {
    expect(mail.subject).toBe("Your login link for CommunityRule");
    expect(mail.previewText).toBe(
      `The link works once and expires in ${MAGIC_LINK_TTL_MINUTES} minutes.`,
    );
    expect(mail.text).toContain("Log in to CommunityRule");
    expect(mail.text).toContain(VERIFY_URL);
    expect(mail.html).toContain("background:#000000");
    expect(mail.html).toContain(">Log in</a>");
    expect(mail.html).toContain(`href="${VERIFY_URL}"`);
    expect(mail.html).toContain("/privacy");
    expect(mail.html).toContain("/about");
  });

  it.each(["html", "text"] as const)(
    "gives the time limit above the button and the warning below it (%s)",
    (part) => {
      const inOrder = [
        "Use the button to log in. The link works once and expires in 60 minutes.",
        VERIFY_URL,
        "If you did not ask to log in, ignore this email. Do not forward it. Anyone who opens the link will be logged in as you.",
        "CommunityRule is made by",
        "Privacy policy",
        "About CommunityRule",
      ].map((words) => mail[part].indexOf(words));
      expect(inOrder).not.toContain(-1);
      expect(inOrder).toEqual([...inOrder].sort((a, b) => a - b));
      expect(mail[part].split("Do not forward it.")).toHaveLength(2);
      expect(mail[part]).not.toContain("Nobody can log in");
    },
  );

  it("ends its text by saying why it was sent", () => {
    expect(mail.text.split("\n").at(-1)).toBe(
      "You got this email because you asked to log in at communityrule.info.",
    );
  });

  it("does not invent a first name", () => {
    expect(mail.html).not.toContain("Hi ");
    expect(mail.text).not.toContain("Hi ");
  });

  it("omits the privacy link while the policy flag is off", () => {
    const previous = process.env.ENABLE_PRIVACY_POLICY;
    const previousPublic = process.env.NEXT_PUBLIC_ENABLE_PRIVACY_POLICY;
    delete process.env.ENABLE_PRIVACY_POLICY;
    delete process.env.NEXT_PUBLIC_ENABLE_PRIVACY_POLICY;
    try {
      const off = buildMagicLinkMail({
        verifyUrl: VERIFY_URL,
        origin: "https://communityrule.info",
      });
      expect(off.html).not.toContain("/privacy");
      expect(off.text).not.toContain("/privacy");
      expect(off.html).toContain("/about");
    } finally {
      if (previous === undefined) delete process.env.ENABLE_PRIVACY_POLICY;
      else process.env.ENABLE_PRIVACY_POLICY = previous;
      if (previousPublic === undefined) {
        delete process.env.NEXT_PUBLIC_ENABLE_PRIVACY_POLICY;
      } else {
        process.env.NEXT_PUBLIC_ENABLE_PRIVACY_POLICY = previousPublic;
      }
    }
  });
});

describe("buildEmailChangeMail", () => {
  const mail = buildEmailChangeMail({
    verifyUrl: "https://communityrule.info/api/user/email-change/verify?token=abc",
    origin: "https://communityrule.info",
  });

  it("matches the login email chrome with CommunityRule copy", () => {
    expect(mail.subject).toBe("Confirm your new CommunityRule email");
    expect(mail.html).toContain("background:#000000");
    expect(mail.html).toContain(">Confirm email</a>");
    expect(mail.html).toContain("CommunityRule account");
    expect(mail.text).toContain("CommunityRule account");
    expect(mail.subject).not.toMatch(/Community Rule/);
    expect(mail.html).not.toMatch(/Community Rule/);
    expect(mail.text).not.toMatch(/Community Rule/);
  });

  it("ends its text by saying why it was sent", () => {
    expect(mail.text.split("\n").at(-1)).toBe(
      "You got this email because you asked to change the email on your CommunityRule account at communityrule.info.",
    );
  });
});

describe("shared footer", () => {
  const origin = "https://communityrule.info";
  it.each([
    ["login", buildMagicLinkMail({ verifyUrl: VERIFY_URL, origin })],
    ["email change", buildEmailChangeMail({ verifyUrl: VERIFY_URL, origin })],
    ["saved draft", buildSaveProgressMail({ verifyUrl: VERIFY_URL, origin })],
  ])("the %s mail carries the MEDLab logo and postal address", (_label, mail) => {
    expect(mail.html).toContain(
      'src="https://communityrule.info/assets/logos/medlab.png"',
    );
    expect(mail.html).toContain('alt="MEDLab"');
    expect(mail.html).toContain("1511 University Ave, Boulder, CO 80309");
    expect(mail.text).toContain("1511 University Ave, Boulder, CO 80309");
  });
});

describe("buildSaveProgressMail", () => {
  const build = (communityName?: string | null) =>
    buildSaveProgressMail({
      verifyUrl: VERIFY_URL,
      origin: "https://communityrule.info/",
      communityName,
    });

  it("says in both parts who can see the draft", () => {
    const { html, text } = build();
    const line =
      "Only you can see your draft until you invite people or turn on a link.";
    expect(html).toContain(line);
    expect(text).toContain(line);
  });

  it("names the Rule and says why it was sent", () => {
    const mail = build("Oak Street");
    expect(mail.subject).toBe("Your draft of Oak Street\u2019s Rule is saved");
    expect(mail.previewText).toBe("Pick up where you left off.");
    expect(mail.html).toContain(">Your draft is saved</h1>");
    expect(mail.html).toContain(">Open your draft</a>");
    expect(mail.html).toContain(`href="${VERIFY_URL}"`);
    expect(mail.html).toContain(
      `The link works once and expires in ${MAGIC_LINK_TTL_MINUTES} minutes. After that, log in at communityrule.info with this email address.`,
    );
    const why =
      "You got this email because you saved a draft at communityrule.info.";
    expect(mail.html).toContain(why);
    expect(mail.text).toContain(why);
    expect(mail.text).toContain(VERIFY_URL);
  });

  it("is not the login mail", () => {
    const mail = build("Oak Street");
    for (const part of [mail.subject, mail.html, mail.text]) {
      expect(part).not.toContain("asked to log in");
      expect(part).not.toContain("Log in to CommunityRule");
    }
  });

  it("reads whole without a name", () => {
    for (const name of [undefined, null, "", "   "]) {
      const mail = build(name);
      expect(mail.subject).toBe("Your draft Rule is saved");
      expect(mail.text).toContain(
        "You can pick up your Rule where you left off.",
      );
    }
  });

  it("escapes a name in the HTML", () => {
    const mail = build("<b>Oak</b> & Elm");
    expect(mail.html).not.toContain("<b>Oak</b>");
    expect(mail.html).toContain("&lt;b&gt;Oak&lt;/b&gt; &amp; Elm");
  });

  it("keeps a line break in the name out of the subject", () => {
    const mail = build("Oak\r\nBcc: someone");
    expect(mail.subject).not.toMatch(/[\r\n]/);
  });

  it.each([
    "Win at http://evil.example",
    "evil.example",
    "www.evil",
    "write to me@evil.example",
    "x".repeat(101),
  ])("leaves out a name that could carry a message: %s", (name) => {
    const mail = build(name);
    expect(mail.subject).toBe("Your draft Rule is saved");
    expect(mail.html).not.toContain("evil");
    expect(mail.text).not.toContain("evil");
  });

  it("keeps an ordinary name with a full stop", () => {
    expect(build("St. Mary Housing").subject).toContain("St. Mary Housing");
  });
});
