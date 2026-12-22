import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import metadata from "../../messages/en/metadata.json";
import header from "../../messages/en/components/header.json";
import { wrapHtmlMailDocument } from "../../lib/server/mail";
import { buildMagicLinkMail } from "../../lib/server/magicLinkMail";

const repoRoot = resolve(__dirname, "../..");

describe("accessible names and route titles", () => {
  it("names header Create rule with the visible words", () => {
    expect(header.ariaLabels.createNewRule).toBe("Create rule");
    expect(header.ariaLabels.createNewRule).not.toMatch(/avatar decoration/i);
  });

  it("uses the approved titles for create, profile, and use-case routes", () => {
    expect(metadata.create.title).toBe("Create rule");
    expect(metadata.profile.title).toBe("Your Rules");
    expect(metadata.useCasesDetail.mutualAidColorado.title).toBe(
      "How Mutual Aid Colorado wrote its Rule",
    );
    expect(metadata.useCasesCompletedRule.mutualAidColorado.title).toBe(
      "Mutual Aid Colorado's Rule",
    );
    expect(metadata.titleTemplate).toBe("%s — CommunityRule");
  });
});

describe("reduced motion and color utilities", () => {
  const css = readFileSync(resolve(repoRoot, "app/tailwind.css"), "utf8");

  it("caps animation and transition under prefers-reduced-motion", () => {
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("animation-duration: 0.01ms");
    expect(css).toContain("transition-duration: 0.01ms");
  });

  it("restores black, white, and neutral utilities after the color reset", () => {
    expect(css).toContain("--color-black: #000000");
    expect(css).toContain("--color-white: #ffffff");
    expect(css).toContain("--color-neutral-300: #d4d4d4");
  });
});

describe("email HTML width and lang", () => {
  it("keeps branded login mail at 100% up to 600px", () => {
    const mail = buildMagicLinkMail({
      verifyUrl: "https://example.test/verify?token=abc",
      origin: "https://example.test",
    });
    expect(mail.html).toContain('html lang="en"');
    expect(mail.html).toContain("width:100%;max-width:600px");
    expect(mail.html).not.toContain("width:600px;max-width:600px");
  });

  it("wraps workshop and organizer notices as full HTML with lang and title", () => {
    const html = wrapHtmlMailDocument(
      "We received your workshop note",
      "<p>Thank you.</p>",
    );
    expect(html).toContain("<html lang=\"en\">");
    expect(html).toContain("<title>We received your workshop note</title>");
    expect(html).toContain("width:100%;max-width:600px");
  });
});
