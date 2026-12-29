import { describe, expect, it } from "vitest";
import {
  findCopiedNameHit,
  findTeamPeopleHit,
  stripCopiedRuleDocument,
} from "../../lib/create/copiedRuleDocument";
import { TEAM_RULE_SECTIONS } from "../../lib/create/teamRule";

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
  it("does not look in the file name of a picture, which the page does not show", () => {
    expect(
      findCopiedNameHit(
        {
          coreValues: [{ chipId: "care", label: "Care" }],
          customMethodCardFieldBlocksById: {
            care: [
              {
                kind: "upload",
                id: "b1",
                blockTitle: "Sign",
                fileName: "Juniper Street Food Share.png",
                assetUrl: "/api/uploads/11111111-1111-4111-8111-111111111111",
              },
            ],
          },
        },
        "Juniper Street Food Share",
      ),
    ).toBeNull();
  });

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
      lines: 1,
      isOneEntry: true,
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
    ).toEqual({
      categoryName: "Values",
      entryTitle: "Care",
      lines: 1,
      isOneEntry: true,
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
      isNamed
        ? {
            categoryName: "Values",
            entryTitle: "Sharing",
            lines: 1,
            isOneEntry: true,
          }
        : null,
    );
    expect(find()).toBeNull();
    expect(find(" ")).toBeNull();
  });

  const valuesDocument = (...bodies: string[]) => ({
    sections: [
      {
        categoryName: "Values",
        entries: bodies.map((body, index) => ({
          title: `Value ${index + 1}`,
          body,
        })),
      },
    ],
  });

  it("counts every sentence that names the group and gives the first place", () => {
    expect(
      findCopiedNameHit(
        valuesDocument(
          "We care.",
          "FSRN lends tools. FSRN mends them. Ask first.",
          "Fern Street Repair Network, or FSRN, meets on Sundays.",
        ),
        "Fern Street Repair Network",
        "FSRN",
      ),
    ).toEqual({
      categoryName: "Values",
      entryTitle: "Value 2",
      lines: 3,
      isOneEntry: false,
    });
  });

  it("finds a part of the name when the whole name is nowhere", () => {
    const find = (body: string, name = "Juniper Street Food Share") =>
      findCopiedNameHit(valuesDocument(body), name)?.name;
    expect(find("Everyone on Juniper Street eats.")).toBe("Juniper Street");
    expect(find("The Juniper Street Food shelf is full.")).toBe(
      "Juniper Street Food",
    );
    expect(find("Juniper trees grow on every street.")).toBeUndefined();
    expect(find("We care for the street food share.")).toBeUndefined();
    expect(
      find("Members of the group vote.", "Friends of the Library"),
    ).toBeUndefined();
    expect(find("We share The Shed.", "The Shed Collective")).toBeUndefined();
  });

  it("leaves a part of the name alone while the whole name is there", () => {
    expect(
      findCopiedNameHit(
        valuesDocument(
          "Everyone on Juniper Street eats.",
          "Juniper Street Food Share shares food.",
        ),
        "Juniper Street Food Share",
      ),
    ).toEqual({
      categoryName: "Values",
      entryTitle: "Value 2",
      lines: 1,
      isOneEntry: true,
    });
  });
});

describe("findTeamPeopleHit", () => {
  it("counts the sentences that say who on the team does what", () => {
    expect(findTeamPeopleHit({ sections: TEAM_RULE_SECTIONS })).toEqual({
      categoryName: "Membership",
      entryTitle: "Who does what",
      lines: 3,
      isOneEntry: true,
      namesPeople: true,
    });
  });

  it("finds nobody when that entry is gone", () => {
    expect(
      findTeamPeopleHit({
        sections: [
          {
            categoryName: "Values",
            entries: [{ title: "Care", body: "We care." }],
          },
        ],
      }),
    ).toBeNull();
  });
});
