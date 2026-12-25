import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import copy from "../../messages/en/deletedRuleCopy.json";
import { deletedRuleCopyUrl } from "../../lib/sharePaths";
import { deletedRuleCopyToken } from "../../lib/server/deletedRuleCopyToken";

const findFirstMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => true,
  getSessionPepper: () => PEPPER,
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    deletedRuleCopy: {
      findFirst: (...args: unknown[]) => findFirstMock(...args),
    },
  },
}));

import { GET } from "../../app/api/deleted-rules/[id]/route";

const PEPPER = "test-pepper-16chars";
const NOW = new Date("2026-12-25T10:00:00.000Z");

const open = (id: string, token: string) =>
  GET(new NextRequest(deletedRuleCopyUrl("https://x.test", id, token)), {
    params: Promise.resolve({ id }),
  });

describe("GET /api/deleted-rules/[id]", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: NOW });
    findFirstMock.mockReset();
    findFirstMock.mockResolvedValue({
      filename: "Jardín CommunityRule.pdf",
      pdf: new TextEncoder().encode("%PDF-1.3"),
    });
    return () => vi.useRealTimers();
  });

  it("downloads the PDF without a login, and lets nothing keep it", async () => {
    const res = await open("copy-1", deletedRuleCopyToken("copy-1", PEPPER));

    expect(res.status).toBe(200);
    expect(await res.text()).toBe("%PDF-1.3");
    expect(res.headers.get("content-type")).toBe("application/pdf");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(res.headers.get("content-disposition")).toContain("attachment");
    expect(findFirstMock).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "copy-1", expiresAt: { gt: NOW } },
      }),
    );
  });

  it.each([
    ["no token", ""],
    ["a made-up token", "x".repeat(43)],
    ["the token of another PDF", deletedRuleCopyToken("copy-2", PEPPER)],
  ])("refuses %s without looking for the PDF", async (_name, token) => {
    const res = await open("copy-1", token);
    expect(res.status).toBe(404);
    expect(findFirstMock).not.toHaveBeenCalled();
  });

  it("says in plain text that a PDF past its 30 days is gone", async () => {
    findFirstMock.mockResolvedValue(null);
    const res = await open("copy-1", deletedRuleCopyToken("copy-1", PEPPER));
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(await res.text()).toBe(copy.noLongerHere);
  });
});
