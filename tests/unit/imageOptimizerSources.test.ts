import { describe, expect, it } from "vitest";
import { hasLocalMatch } from "next/dist/shared/lib/match-local-pattern";
import nextConfig from "../../next.config.mjs";

describe("image optimizer sources", () => {
  const allowed = (src: string) =>
    hasLocalMatch(nextConfig.images.localPatterns, src);

  it("serves the site's own pictures", () => {
    expect(allowed("/assets/logos/community-rule.svg")).toBe(true);
    expect(allowed("/content/blog/how-communityrule-works-tag.svg")).toBe(true);
  });

  it("never serves an uploaded picture, whose Rule may be private", () => {
    expect(allowed("/api/uploads/0b8f5a3e-1111-4222-8333-444455556666")).toBe(
      false,
    );
    expect(allowed("/assets/../api/uploads/x")).toBe(false);
  });
});
