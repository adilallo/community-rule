import { afterEach, describe, expect, it } from "vitest";
import { umamiTracker } from "../../lib/umami";

const KEYS = ["NEXT_PUBLIC_UMAMI_SRC", "NEXT_PUBLIC_UMAMI_WEBSITE_ID"] as const;
const ORIGINAL = Object.fromEntries(
  KEYS.map((key) => [key, process.env[key]]),
) as Record<(typeof KEYS)[number], string | undefined>;

afterEach(() => {
  for (const key of KEYS) {
    const original = ORIGINAL[key];
    if (original === undefined) delete process.env[key];
    else process.env[key] = original;
  }
});

describe("umamiTracker", () => {
  it("is off when either env var is missing", () => {
    delete process.env.NEXT_PUBLIC_UMAMI_SRC;
    delete process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
    expect(umamiTracker()).toBeNull();
    process.env.NEXT_PUBLIC_UMAMI_SRC = "https://analytics.example.com/script.js";
    expect(umamiTracker()).toBeNull();
  });

  it("returns the script URL and website id", () => {
    process.env.NEXT_PUBLIC_UMAMI_SRC =
      "https://analytics.example.com/script.js";
    process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID = "site-1";
    expect(umamiTracker()).toEqual({
      src: "https://analytics.example.com/script.js",
      websiteId: "site-1",
    });
  });

  it("rejects a non-http script URL", () => {
    process.env.NEXT_PUBLIC_UMAMI_SRC = "javascript:alert(1)";
    process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID = "site-1";
    expect(umamiTracker()).toBeNull();
  });

  it("reads env at call time so Cloudron can set it after the image is built", () => {
    delete process.env.NEXT_PUBLIC_UMAMI_SRC;
    delete process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID;
    expect(umamiTracker()).toBeNull();
    process.env.NEXT_PUBLIC_UMAMI_SRC =
      "https://analytics.communityrule.info/script.js";
    process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID = "staging-site";
    expect(umamiTracker()).toEqual({
      src: "https://analytics.communityrule.info/script.js",
      websiteId: "staging-site",
    });
  });
});
