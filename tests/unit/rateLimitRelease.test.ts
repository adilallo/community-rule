import { describe, expect, it } from "vitest";
import { rateLimitKey, rateLimitRelease } from "../../lib/server/rateLimit";

describe("rateLimitRelease", () => {
  it("frees only the key it is given", () => {
    expect(rateLimitKey("release-a", 60_000).ok).toBe(true);
    expect(rateLimitKey("release-b", 60_000).ok).toBe(true);
    rateLimitRelease("release-a");
    expect(rateLimitKey("release-a", 60_000).ok).toBe(true);
    expect(rateLimitKey("release-b", 60_000).ok).toBe(false);
  });
});
