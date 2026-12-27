import { describe, expect, it } from "vitest";
import {
  findCopiedNameHit,
  stripCopiedRuleDocument,
} from "../../lib/create/copiedRuleDocument";

describe("stripCopiedRuleDocument", () => {
  it("drops name, description, photo, color, save-email and how to suggest changes", () => {
    const out = stripCopiedRuleDocument({
      title: "Juniper Street Food Share",
      communityContext: "A neighborhood share.",
      communityAvatarUrl: "https://example.test/a.png",
      communityAvatarFileName: "a.png",
      surfaceColor: "hsl(72, 92%, 89%)",
      communityLocation: "Boulder",
      orgType: "mutualAid",
      communitySaveEmail: "a@example.com",
      howToSuggestChanges: "Come to the Sunday meeting",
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
    expect(out.howToSuggestChanges).toBeUndefined();
    expect(out.sections).toEqual([
      {
        categoryName: "Values",
        entries: [{ title: "Care", body: "We care." }],
      },
    ]);
  });

  it("drops added sections of what is not in the Rule", () => {
    const text = (id: string) => [
      { kind: "text", id, blockTitle: "Who", placeholderText: "Everyone" },
    ];
    const out = stripCopiedRuleDocument({
      sections: [],
      coreValues: [{ chipId: "care", label: "Care" }],
      customMethodCardFieldBlocksById: {
        care: text("a"),
        "tools-first": text("b"),
      },
    });
    expect(out.customMethodCardFieldBlocksById).toEqual({ care: text("a") });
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

  it("finds the name in a section added to a value", () => {
    expect(
      findCopiedNameHit(
        {
          coreValues: [{ chipId: "care", label: "Care", meaning: "We care." }],
          customMethodCardFieldBlocksById: {
            care: [
              {
                kind: "text",
                id: "b1",
                blockTitle: "How we welcome people",
                placeholderText: "Say hello from Juniper Street Food Share.",
              },
            ],
          },
        },
        "Juniper Street Food Share",
      ),
    ).toEqual({ categoryName: "Values", entryTitle: "Care" });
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

  it.each([
    ["The Fern-run shed is open on Sundays.", true],
    ["Ask FERN before you lend a saw.", true],
    ["FERN’s tools stay in the shed.", true],
    ["We plant a fern by the door.", false],
    ["FERNS grow by the door.", false],
    ["Take the REFERN road.", false],
  ])("looks for a short name as a word of its own: %s", (body, isNamed) => {
    const shortName = body.includes("Fern-run") ? "Fern" : "FERN";
    const document = {
      sections: [
        {
          categoryName: "Values",
          entries: [
            { title: "Care", body: "We care." },
            { title: "Sharing", body },
          ],
        },
      ],
    };
    const find = (short?: string) =>
      findCopiedNameHit(document, "Fern Street Repair Network", short);
    expect(find(shortName)).toEqual(
      isNamed ? { categoryName: "Values", entryTitle: "Sharing" } : null,
    );
    expect(find()).toBeNull();
    expect(find(" ")).toBeNull();
  });
});
