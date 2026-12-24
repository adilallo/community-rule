import { describe, expect, it } from "vitest";
import {
  duplicateRuleTitle,
  findCopiedNameHit,
  stripCopiedRuleDocument,
} from "../../lib/create/copiedRuleDocument";

describe("duplicateRuleTitle", () => {
  it("leaves a name that fits as it is", () => {
    expect(duplicateRuleTitle("Juniper Street Food Share")).toBe(
      "Juniper Street Food Share (Copy)",
    );
    expect(duplicateRuleTitle("a".repeat(41))).toBe(`${"a".repeat(41)} (Copy)`);
  });

  it("cuts a longer name so the copy can still be saved", () => {
    const title = duplicateRuleTitle("b".repeat(48));
    expect(title).toBe(`${"b".repeat(41)} (Copy)`);
    expect(title).toHaveLength(48);
  });

  it("does not stack endings that no longer fit", () => {
    const first = duplicateRuleTitle("c".repeat(48));
    expect(duplicateRuleTitle(first)).toBe(first);
  });

  it("never cuts through an emoji or leaves a space before the ending", () => {
    const family = "👩‍👩‍👧‍👦";
    expect(duplicateRuleTitle(`${"d".repeat(35)} ${family}${family}`)).toBe(
      `${"d".repeat(35)} (Copy)`,
    );
  });
});

describe("stripCopiedRuleDocument", () => {
  it("drops name, description, photo, color, and save-email", () => {
    const out = stripCopiedRuleDocument({
      title: "Juniper Street Food Share",
      communityContext: "A neighborhood share.",
      communityAvatarUrl: "https://example.test/a.png",
      communityAvatarFileName: "a.png",
      surfaceColor: "hsl(72, 92%, 89%)",
      communityLocation: "Boulder",
      orgType: "mutualAid",
      communitySaveEmail: "a@example.com",
      sections: [
        {
          categoryName: "Values",
          entries: [{ title: "Care", body: "We care." }],
        },
      ],
    });
    expect(out.title).toBeUndefined();
    expect(out.communityContext).toBeUndefined();
    expect(out.communityAvatarUrl).toBeUndefined();
    expect(out.communityAvatarFileName).toBeUndefined();
    expect(out.surfaceColor).toBeUndefined();
    expect(out.communityLocation).toBeUndefined();
    expect(out.orgType).toBeUndefined();
    expect(out.communitySaveEmail).toBeUndefined();
    expect(out.sections).toEqual([
      {
        categoryName: "Values",
        entries: [{ title: "Care", body: "We care." }],
      },
    ]);
  });
});

describe("findCopiedNameHit", () => {
  it("returns the first entry that still names the original group", () => {
    expect(
      findCopiedNameHit(
        {
          sections: [
            {
              categoryName: "Values",
              entries: [
                {
                  title: "Solidarity",
                  body: "Juniper Street Food Share members share food.",
                },
              ],
            },
          ],
        },
        "Juniper Street Food Share",
      ),
    ).toEqual({
      categoryName: "Values",
      entryTitle: "Solidarity",
    });
  });

  it("returns null when the name is gone", () => {
    expect(
      findCopiedNameHit(
        {
          sections: [
            {
              categoryName: "Values",
              entries: [{ title: "Care", body: "We care." }],
            },
          ],
        },
        "Juniper Street Food Share",
      ),
    ).toBeNull();
  });
});
