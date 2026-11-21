import { beforeEach, describe, expect, it, vi } from "vitest";

const getReadablePublishedRuleMock = vi.fn();
const getSessionUserMock = vi.fn();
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
  rateLimitKey: () => ({ ok: true }),
}));

vi.mock("../../lib/server/publishedRules", () => ({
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
});
