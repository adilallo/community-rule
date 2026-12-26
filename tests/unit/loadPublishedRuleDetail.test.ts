import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fetchPublishedRuleDetail,
  loadPublishedRuleDetail,
} from "../../lib/create/api";

const RULE = {
  id: "rule-1",
  title: "Garden coop",
  summary: null,
  document: { sections: [] },
};
const answers = (status: number, body: unknown) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json(body, { status })),
  );

afterEach(() => vi.unstubAllGlobals());

describe("loadPublishedRuleDetail", () => {
  it("returns the Rule and whether it is the viewer's own", async () => {
    answers(200, { rule: RULE, viewerIsOwner: true });
    expect(await loadPublishedRuleDetail("rule-1")).toEqual({
      ok: true,
      detail: { rule: RULE, viewerIsOwner: true },
    });
  });

  it("says notFound only for the server's own answer", async () => {
    answers(404, { error: { code: "not_found", message: "Not found" } });
    expect(await loadPublishedRuleDetail("rule-1")).toEqual({
      ok: false,
      reason: "notFound",
    });
    expect(await fetchPublishedRuleDetail("rule-1")).toBeNull();
  });

  it.each([
    ["a 404 from something in between", 404, {}],
    ["a server fault", 500, { error: { code: "internal_error" } }],
    ["too many requests", 429, { error: { code: "rate_limited" } }],
    ["an answer without a Rule", 200, { viewerIsOwner: true }],
  ])("says failed for %s", async (_name, status, body) => {
    answers(status, body);
    expect(await loadPublishedRuleDetail("rule-1")).toEqual({
      ok: false,
      reason: "failed",
    });
  });

  it("says failed without a connection", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    expect(await loadPublishedRuleDetail("rule-1")).toEqual({
      ok: false,
      reason: "failed",
    });
  });
});
