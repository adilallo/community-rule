import { describe, expect, it } from "vitest";
import { aggregateRuleLaunchCounts } from "../../lib/server/ruleLaunchCounts";

describe("aggregateRuleLaunchCounts", () => {
  it("folds cells under five and reports Rules finished", () => {
    const rows = [
      ...Array.from({ length: 5 }, () => ({
        orgType: "mutualAid",
        place: "Boulder",
      })),
      ...Array.from({ length: 5 }, () => ({
        orgType: "mutualAid",
        place: "boulder",
      })),
      { orgType: "nonprofit", place: "Denver" },
      { orgType: "workersCoop", place: "Oakland" },
    ];
    const counts = aggregateRuleLaunchCounts(rows);
    expect(counts.finished).toBe(12);
    expect(counts.cells).toEqual([
      {
        orgType: "mutualAid",
        place: "Boulder",
        count: 10,
        folded: false,
      },
      {
        orgType: null,
        place: null,
        count: 2,
        folded: true,
      },
    ]);
  });

  it("returns no cells when nothing is finished", () => {
    expect(aggregateRuleLaunchCounts([])).toEqual({ finished: 0, cells: [] });
  });
});
