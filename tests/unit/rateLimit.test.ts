import { afterEach, describe, expect, it, vi } from "vitest";
import { rateLimitHits, rateLimitKey } from "../../lib/server/rateLimit";

describe("rateLimitHits", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows maxHits inside the window then returns wait time", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
    expect(rateLimitHits("k", 2, 60_000).ok).toBe(true);
    expect(rateLimitHits("k", 2, 60_000).ok).toBe(true);
    const limited = rateLimitHits("k", 2, 60_000);
    expect(limited).toEqual({ ok: false, retryAfterMs: 60_000 });
  });
});

describe("rateLimitKey", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows one call per interval", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
    expect(rateLimitKey("once", 1_000).ok).toBe(true);
    expect(rateLimitKey("once", 1_000).ok).toBe(false);
  });
});
