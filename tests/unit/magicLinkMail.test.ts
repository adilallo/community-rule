import { describe, expect, it } from "vitest";
import { MAGIC_LINK_TTL_MINUTES } from "../../lib/privacyRetention";
import {
  buildEmailChangeMail,
  buildMagicLinkMail,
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
      `It works once, for ${MAGIC_LINK_TTL_MINUTES} minutes.`,
    );
    expect(mail.text).toContain("Log in to CommunityRule");
    expect(mail.text).toContain(VERIFY_URL);
    expect(mail.text).toContain(
      `It works once, for ${MAGIC_LINK_TTL_MINUTES} minutes.`,
    );
    expect(mail.html).toContain("background:#000000");
    expect(mail.html).toContain(">Log in</a>");
    expect(mail.html).toContain(`href="${VERIFY_URL}"`);
    expect(mail.html).toContain("/privacy");
    expect(mail.html).toContain("/about");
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
});
