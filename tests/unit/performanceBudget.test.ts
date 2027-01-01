import { describe, expect, it } from "vitest";
import budgets from "../../performance-budgets.json";
import {
  compareWithBudget,
  isRecordOnly,
  localOrigin,
  localUrl,
} from "../../scripts/performance-budget.mjs";

const [budget] = budgets;

function audits(totalKB: number) {
  return {
    "resource-summary": {
      details: {
        items: [
          {
            resourceType: "total",
            transferSize: totalKB * 1024,
            requestCount: 12,
          },
        ],
      },
    },
    "largest-contentful-paint": { numericValue: 2600 },
  };
}

function row(rows: { limit: string }[], limit: string) {
  return rows.find((candidate) => candidate.limit === limit);
}

describe("performance budget file", () => {
  it("holds one set, for every page", () => {
    expect(budgets.map((entry) => entry.path)).toEqual(["/*"]);
  });

  it("keeps the limits that were agreed", () => {
    expect(
      Object.fromEntries(
        budget.resourceSizes.map((size) => [size.resourceType, size.budget]),
      ),
    ).toEqual({
      script: 300,
      total: 500,
      image: 100,
      stylesheet: 50,
      font: 50,
    });
    expect(
      Object.fromEntries(
        budget.timings.map((timing) => [timing.metric, timing.budget]),
      ),
    ).toMatchObject({
      "first-contentful-paint": 1800,
      "largest-contentful-paint": 2500,
      "cumulative-layout-shift": 0.1,
      "server-response-time": 800,
    });
  });
});

describe("performance budget check", () => {
  it("passes a page on the limit and catches one just over it", () => {
    expect(
      row(compareWithBudget(budget, audits(500)), "total KB"),
    ).toMatchObject({ over: false });
    expect(
      row(compareWithBudget(budget, audits(500.5)), "total KB"),
    ).toMatchObject({ actual: 500.5, max: 500, over: true });
  });

  it("checks timings, and says when one was not measured", () => {
    const rows = compareWithBudget(budget, audits(100));
    expect(row(rows, "largest-contentful-paint")).toMatchObject({ over: true });
    expect(row(rows, "interaction-to-next-paint")).toMatchObject({
      actual: null,
      over: false,
    });
  });

  it("only records the create flow and the profile", () => {
    expect(isRecordOnly("/create")).toBe(true);
    expect(isRecordOnly("/create/core-values")).toBe(true);
    expect(isRecordOnly("/profile")).toBe(true);
    expect(isRecordOnly("/")).toBe(false);
    expect(isRecordOnly("/r/abcd-efgh")).toBe(false);
  });

  it("refuses an address that is not on this machine", () => {
    expect(localOrigin("http://127.0.0.1:3010")).toBe("http://127.0.0.1:3010");
    expect(() => localOrigin("https://communityrule.info")).toThrow();
    expect(() => localOrigin("http://127.0.0.1.example.com")).toThrow();
    const origin = "http://127.0.0.1:3010";
    expect(localUrl("/about", origin)).toBe(`${origin}/about`);
    expect(() => localUrl("https://example.com/x", origin)).toThrow();
    expect(() => localUrl("//example.com/x", origin)).toThrow();
  });
});
