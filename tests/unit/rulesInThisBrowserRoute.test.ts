import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const findRule = vi.hoisted(() => vi.fn());
vi.mock("../../lib/server/ruleInThisBrowser", () => ({
  findRuleInThisBrowser: findRule,
}));

import { GET } from "../../app/api/rules/in-this-browser/route";
import { fetchRuleInThisBrowser } from "../../lib/create/api";

const ask = () =>
  GET(new NextRequest("https://x.test/api/rules/in-this-browser"), undefined);

beforeEach(() => {
  findRule.mockReset();
  vi.unstubAllGlobals();
});

describe("GET /api/rules/in-this-browser", () => {
  it.each([
    ["the Rule's id and nothing else", { id: "r1", title: "Oak Street" }, "r1"],
    ["null when there is none", null, null],
  ])("answers with %s, and no cache keeps it", async (_what, rule, ruleId) => {
    findRule.mockResolvedValue(rule);
    const res = await ask();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ruleId });
    expect(res.headers.get("cache-control")).toBe("private, no-store");
  });

  it("is an error when it could not be looked up", async () => {
    findRule.mockResolvedValue(undefined);
    expect((await ask()).status).toBe(503);
  });
});

describe("fetchRuleInThisBrowser", () => {
  it("reads both answers of the route", async () => {
    vi.stubGlobal("fetch", () => ask());
    findRule.mockResolvedValue({ id: "r1", title: "Oak Street" });
    await expect(fetchRuleInThisBrowser()).resolves.toEqual({
      ok: true,
      ruleId: "r1",
    });
    findRule.mockResolvedValue(null);
    await expect(fetchRuleInThisBrowser()).resolves.toEqual({
      ok: true,
      ruleId: null,
    });
  });

  it.each([
    ["an error", async () => new Response("{}", { status: 503 })],
    ["another shape", async () => Response.json({})],
    ["a page", async () => new Response("<html>")],
    ["no network", () => Promise.reject(new TypeError("offline"))],
  ])("never takes %s for no Rule", async (_what, fetchMock) => {
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchRuleInThisBrowser()).resolves.toEqual({ ok: false });
  });
});
