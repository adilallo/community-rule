import { describe, expect, it } from "vitest";
import { finishedAtIso } from "../../lib/create/lastPublishedRule";

describe("finishedAtIso", () => {
  it("normalizes strings and dates", () => {
    expect(finishedAtIso("2026-11-08T12:00:00.000Z")).toBe(
      "2026-11-08T12:00:00.000Z",
    );
    expect(finishedAtIso(new Date("2026-11-08T12:00:00.000Z"))).toBe(
      "2026-11-08T12:00:00.000Z",
    );
  });

  it("returns undefined for empty or invalid values", () => {
    expect(finishedAtIso("")).toBeUndefined();
    expect(finishedAtIso("not-a-date")).toBeUndefined();
    expect(finishedAtIso(null)).toBeUndefined();
  });
});
