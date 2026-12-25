import { describe, expect, it } from "vitest";
import { nextCopyTitle } from "../../lib/create/nextCopyTitle";

const ORIGINAL = "Juniper Street Food Share";
const FULL = "x".repeat(48);

describe("nextCopyTitle", () => {
  it.each([
    ["the first copy", ORIGINAL, [ORIGINAL], `${ORIGINAL} 2`],
    ["the next copy", ORIGINAL, [ORIGINAL, `${ORIGINAL} 2`], `${ORIGINAL} 3`],
    [
      "a free number between copies",
      ORIGINAL,
      [ORIGINAL, `${ORIGINAL} 3`],
      `${ORIGINAL} 2`,
    ],
    [
      "a copy of a copy",
      `${ORIGINAL} 2`,
      [ORIGINAL, `${ORIGINAL} 2`],
      `${ORIGINAL} 3`,
    ],
    ["a number of its own", "Unit 12", ["Unit 12"], "Unit 12 2"],
    ["a year", "Garden 2026", ["Garden", "Garden 2026"], "Garden 2026 2"],
    ["an older copy", `${ORIGINAL} (Copy)`, [], `${ORIGINAL} (Copy) 2`],
    ["a name of only a number", "12", ["12"], "12 2"],
    ["someone who owns nothing else", ORIGINAL, [], `${ORIGINAL} 2`],
  ])("%s", (_case, title, owned, expected) => {
    expect(nextCopyTitle({ title, isCopy: false }, owned)).toBe(expected);
  });

  it("counts on from a copy whose original is gone", () => {
    expect(
      nextCopyTitle({ title: `${ORIGINAL} 2`, isCopy: true }, [
        `${ORIGINAL} 2`,
      ]),
    ).toBe(`${ORIGINAL} 3`);
  });

  it("stays within 48 characters and still finds a free name", () => {
    const names = [FULL];
    let source = { title: FULL, isCopy: false };
    for (let i = 2; i <= 12; i += 1) {
      const title = nextCopyTitle(source, names);
      expect(title.length).toBeLessThanOrEqual(48);
      expect(title).toMatch(new RegExp(`^x+ ${i}$`));
      expect(names).not.toContain(title);
      names.push(title);
      source = { title, isCopy: true };
    }
  });

  it("does not cut an emoji in half", () => {
    const title = nextCopyTitle(
      { title: `${"x".repeat(45)}\u{1F331}x`, isCopy: false },
      [],
    );
    expect(title).toBe(`${"x".repeat(45)} 2`);
  });
});
