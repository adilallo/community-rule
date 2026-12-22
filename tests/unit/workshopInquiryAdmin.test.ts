import { createHash } from "crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const cookieJar = new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = cookieJar.get(name);
      return value ? { value } : undefined;
    },
    set: (name: string, value: string) => {
      cookieJar.set(name, value);
    },
  }),
  headers: async () => ({ get: () => "203.0.113.10" }),
}));

vi.mock("../../lib/server/env", () => ({
  getSessionPepper: () => "session-secret-session",
}));

import {
  grantWorkshopInquiryAdmin,
  isWorkshopInquiryAdmin,
  WORKSHOP_INQUIRY_ADMIN_COOKIE,
  csvSafeCell,
} from "../../lib/server/workshopInquiryAdmin";
import { pruneRateLimitKeys } from "../../lib/server/rateLimit";

describe("csvSafeCell", () => {
  it("prefixes formula-like cells with an apostrophe", () => {
    expect(csvSafeCell("=1+1")).toBe("'=1+1");
    expect(csvSafeCell("+cmd")).toBe("'+cmd");
    expect(csvSafeCell("-2")).toBe("'-2");
    expect(csvSafeCell("@sum")).toBe("'@sum");
  });

  it("leaves ordinary text unchanged", () => {
    expect(csvSafeCell("Ada Lovelace")).toBe("Ada Lovelace");
  });
});

describe("workshop inquiry admin cookie", () => {
  beforeEach(() => {
    cookieJar.clear();
    pruneRateLimitKeys(Date.now() + 2 * 24 * 60 * 60 * 1000);
    vi.stubEnv("WORKSHOP_INQUIRY_ADMIN_TOKEN", "correct-password");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("sets a signed expiring cookie, not an unsalted SHA-256 of the password", async () => {
    expect(await grantWorkshopInquiryAdmin("correct-password")).toBe(true);
    const cookie = cookieJar.get(WORKSHOP_INQUIRY_ADMIN_COOKIE);
    expect(cookie).toMatch(/^\d+\.[A-Za-z0-9_-]+$/);
    const unsalted = createHash("sha256")
      .update("correct-password")
      .digest("hex");
    expect(cookie).not.toBe(unsalted);
    expect(cookie).not.toContain("correct-password");
    expect(await isWorkshopInquiryAdmin()).toBe(true);
  });

  it("rejects the wrong password and locks out after repeated failures", async () => {
    for (let i = 0; i < 5; i += 1) {
      expect(await grantWorkshopInquiryAdmin("wrong-password")).toBe(false);
    }
    expect(await grantWorkshopInquiryAdmin("correct-password")).toBe(false);
    expect(cookieJar.size).toBe(0);
  });
});
