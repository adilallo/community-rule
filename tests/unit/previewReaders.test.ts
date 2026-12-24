import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config.mjs";

describe("link preview readers that need the title up front", () => {
  it.each([
    "Mozilla/5.0 (compatible; Bluesky Cardyb/1.1; +mailto:support@bsky.app)",
    "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
    "facebookexternalhit/1.1",
  ])("includes %s", (reader) => {
    expect(nextConfig.htmlLimitedBots.test(reader)).toBe(true);
  });

  it("leaves people's browsers out", () => {
    expect(
      nextConfig.htmlLimitedBots.test(
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
      ),
    ).toBe(false);
  });
});
