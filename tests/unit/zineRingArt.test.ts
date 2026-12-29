import { describe, expect, it } from "vitest";
import {
  ringPaths,
  ringPeople,
} from "../../app/(marketing)/blog/integrating-new-members-without-dilution/_components/ringArt";

const FRAME = {
  width: 390,
  height: 585,
  start: 11,
  fresh: 5,
  full: 26,
  narrow: true,
};

/** The corners of the box that holds every number of a path. */
function boxOf(path: string) {
  const numbers = (path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);
  const xs = numbers.filter((_, index) => index % 2 === 0);
  const ys = numbers.filter((_, index) => index % 2 === 1);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

describe("the ring of zine 003", () => {
  it("adds one newcomer at a time and moves nobody out", () => {
    const before = ringPeople(FRAME, 0);
    const after = ringPeople(FRAME, 1);
    expect(before).toHaveLength(16);
    expect(before.filter(Boolean)).toHaveLength(5);
    expect(after).toHaveLength(17);
    expect(after.filter(Boolean)).toHaveLength(6);
  });

  it.each([0, 5, 10])("stays inside its frame with %i more people", (added) => {
    const { purple, orange } = ringPaths(ringPeople(FRAME, added), FRAME);
    for (const path of [purple, orange]) {
      expect(path).not.toContain("NaN");
      const [left, top, right, bottom] = boxOf(path);
      expect(left).toBeGreaterThanOrEqual(0);
      expect(top).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(FRAME.width);
      expect(bottom).toBeLessThanOrEqual(FRAME.height);
    }
  });
});
