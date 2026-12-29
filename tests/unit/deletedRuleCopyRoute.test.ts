import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import copy from "../../messages/en/deletedRuleCopy.json";
import { deletedRuleCopyUrl } from "../../lib/sharePaths";
import { deletedRuleCopyToken } from "../../lib/server/deletedRuleCopyToken";

const findUniqueMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => true,
  getSessionPepper: () => PEPPER,
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    deletedRuleCopy: {
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
    },
  },
}));

import { GET } from "../../app/api/deleted-rules/[id]/route";

const PEPPER = "test-pepper-16chars";
const NOW = new Date("2026-12-25T10:00:00.000Z");

const ENDS_AT = NOW.getTime() + 30 * 24 * 60 * 60 * 1000;

const tokenFor = (id: string, endsAt = ENDS_AT) =>
  deletedRuleCopyToken(id, endsAt, PEPPER);
const open = (id: string, token: string, endsAt = ENDS_AT) =>
  GET(new NextRequest(deletedRuleCopyUrl("https://x.test", id, endsAt, token)), {
    params: Promise.resolve({ id }),
  });

describe("GET /api/deleted-rules/[id]", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: NOW });
    findUniqueMock.mockReset();
    findUniqueMock.mockResolvedValue({
      filename: "Jardín CommunityRule.pdf",
      pdf: new TextEncoder().encode("%PDF-1.3"),
    });
    return () => vi.useRealTimers();
  });

  it("downloads the PDF without a login, and lets nothing keep it", async () => {
    const res = await open("copy-1", tokenFor("copy-1"));

    expect(res.status).toBe(200);
    expect(await res.text()).toBe("%PDF-1.3");
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(res.headers.get("content-disposition")).toContain("attachment");
    expect(findUniqueMock).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: "copy-1" } }),
    );
  });

  it.each([
    ["no token", ""],
    ["a made-up token", "x".repeat(43)],
    ["the token of another PDF", tokenFor("copy-2")],
    ["the token of another end date", tokenFor("copy-1", ENDS_AT - 1)],
  ])("refuses %s without looking for the PDF", async (_name, token) => {
    const res = await open("copy-1", token);
    expect(res.status).toBe(404);
    expect(findUniqueMock).not.toHaveBeenCalled();
  });

  it("works until the end date in the link and not after, without a lookup", async () => {
    vi.setSystemTime(ENDS_AT - 1);
    expect((await open("copy-1", tokenFor("copy-1"))).status).toBe(200);

    findUniqueMock.mockClear();
    vi.setSystemTime(ENDS_AT);
    const res = await open("copy-1", tokenFor("copy-1"));
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(await res.text()).toBe(copy.noLongerHere);
    expect(findUniqueMock).not.toHaveBeenCalled();
  });

  it.each(["", "abc", "NaN", "Infinity", "-1"])(
    "refuses the end date %j",
    async (until) => {
      const url = new URL(
        deletedRuleCopyUrl("https://x.test", "copy-1", ENDS_AT, tokenFor("copy-1")),
      );
      url.searchParams.set("until", until);
      const res = await GET(new NextRequest(url), {
        params: Promise.resolve({ id: "copy-1" }),
      });
      expect(res.status).toBe(404);
      expect(findUniqueMock).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["is gone", null],
    ["is not made yet", { filename: "Jardín CommunityRule.pdf", pdf: null }],
  ])("says in plain text that a PDF %s", async (_name, stored) => {
    findUniqueMock.mockResolvedValue(stored);
    const res = await open("copy-1", tokenFor("copy-1"));
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(await res.text()).toBe(copy.noLongerHere);
  });
});
