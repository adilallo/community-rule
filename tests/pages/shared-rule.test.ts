import { beforeEach, describe, expect, it, vi } from "vitest";

const getReadablePublishedRuleMock = vi.fn();
const getSessionUserMock = vi.fn();
const rateLimitKeyMock = vi.fn();
const notFoundMock = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND");
});

vi.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
}));

vi.mock("next/headers", () => ({
  headers: async () =>
    new Headers({ "x-forwarded-for": "203.0.113.8" }),
}));

vi.mock("../../lib/server/rateLimit", () => ({
  rateLimitKey: (...args: unknown[]) => rateLimitKeyMock(...args),
}));

vi.mock("../../lib/server/publishedRules", () => ({
  SHARE_LOOKUP_MISS_INTERVAL_MS: 1_000,
  getReadablePublishedRule: (...args: unknown[]) =>
    getReadablePublishedRuleMock(...args),
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
}));

import { generateMetadata } from "../../app/(marketing)/r/[shareSlug]/page";

describe("shared Rule page", () => {
  beforeEach(() => {
    getReadablePublishedRuleMock.mockReset();
    getSessionUserMock.mockReset();
    rateLimitKeyMock.mockReset();
    rateLimitKeyMock.mockReturnValue({ ok: true });
    notFoundMock.mockClear();
    getSessionUserMock.mockResolvedValue(null);
  });

  it("returns 404 when the share link is off or unknown", async () => {
    getReadablePublishedRuleMock.mockResolvedValue(null);
    await expect(
      generateMetadata({
        params: Promise.resolve({ shareSlug: "k7f2-9qxm" }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(notFoundMock).toHaveBeenCalled();
  });

  it("opens a link typed in capitals", async () => {
    getReadablePublishedRuleMock.mockResolvedValue(null);
    await expect(
      generateMetadata({
        params: Promise.resolve({ shareSlug: "K7F2-9QXM" }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(getReadablePublishedRuleMock).toHaveBeenCalledWith(
      expect.objectContaining({ idOrSlug: "k7f2-9qxm" }),
    );
  });

  it("does not look up a malformed slug when the miss limit refuses", async () => {
    rateLimitKeyMock.mockReturnValue({ ok: false, retryAfterMs: 1_000 });
    await expect(
      generateMetadata({
        params: Promise.resolve({ shareSlug: "not-a-slug" }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    expect(rateLimitKeyMock).toHaveBeenCalledWith(
      "share-lookup-miss:203.0.113.8",
      1_000,
    );
    expect(getReadablePublishedRuleMock).not.toHaveBeenCalled();
  });
});
