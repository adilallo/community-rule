import { afterEach, describe, expect, it, vi } from "vitest";
import {
  guestUploadQuotaAllows,
  pruneRateLimitKeys,
  rateLimitHits,
  rateLimitKey,
  recordGuestUpload,
} from "../../lib/server/rateLimit";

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

  it("forgets keys after a day", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
    expect(rateLimitKey("stale", 1_000).ok).toBe(true);
    vi.setSystemTime(new Date("2026-01-02T00:00:01.000Z"));
    pruneRateLimitKeys(Date.now());
    expect(rateLimitKey("stale", 1_000).ok).toBe(true);
  });
});

describe("guest upload quota", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("stops a guest after the daily count", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
    const ip = `quota-${Math.random()}`;
    const limits = { count: 2, bytes: 10_000 };
    expect(guestUploadQuotaAllows(ip, 100, limits)).toBe(true);
    recordGuestUpload(ip, 100);
    expect(guestUploadQuotaAllows(ip, 100, limits)).toBe(true);
    recordGuestUpload(ip, 100);
    expect(guestUploadQuotaAllows(ip, 100, limits)).toBe(false);
  });
});
