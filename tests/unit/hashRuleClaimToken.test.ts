import { describe, expect, it } from "vitest";
import {
  bearerTokenMatches,
  hashRuleClaimToken,
  hashSessionToken,
  timingSafeEqualString,
} from "../../lib/server/hash";

describe("hashRuleClaimToken", () => {
  it("is stable for the same token and pepper", () => {
    const a = hashRuleClaimToken("secret-token", "pepper");
    const b = hashRuleClaimToken("secret-token", "pepper");
    expect(a).toBe(b);
    expect(a).toMatch(/^[a-f0-9]{64}$/);
  });

  it("differs from the session hash of the same token", () => {
    const claim = hashRuleClaimToken("secret-token", "pepper");
    const session = hashSessionToken("secret-token", "pepper");
    expect(claim).not.toBe(session);
  });
});

describe("timingSafeEqualString", () => {
  it("matches equal secrets of different lengths from a naive compare", () => {
    expect(timingSafeEqualString("secret", "secret")).toBe(true);
    expect(timingSafeEqualString("secret", "other")).toBe(false);
    expect(timingSafeEqualString("short", "much-longer-value")).toBe(false);
  });
});

describe("bearerTokenMatches", () => {
  it("accepts a matching Bearer token and rejects a wrong one", () => {
    expect(bearerTokenMatches("Bearer correct-token", "correct-token")).toBe(
      true,
    );
    expect(bearerTokenMatches("Bearer other-token", "correct-token")).toBe(
      false,
    );
    expect(bearerTokenMatches(null, "correct-token")).toBe(false);
  });
});
