import { describe, expect, it } from "vitest";
import { communityCardAnswers } from "../../lib/create/communityCardAnswers";
import {
  KINDS,
  SCALES,
  SIZE_BANDS,
  TRAIT_KEYS,
} from "../../lib/create/deckTypes";
import { setupTraitsFromTickedIds } from "../../lib/create/setupTraits";
import messages from "../../messages/en/index";

const copy = messages.create.community;

function labels(rows: readonly { label: string }[]): string[] {
  return rows.map((row) => row.label);
}

describe("communityCardAnswers", () => {
  it("leaves every answer but the name empty for a community with only a name", () => {
    expect(communityCardAnswers({ title: " River Mutual Aid " }, copy)).toEqual({
      name: "River Mutual Aid",
      description: undefined,
      place: undefined,
      kinds: [],
      scales: [],
      size: undefined,
      maturity: undefined,
      setup: [],
    });
  });

  it("treats blank text as a missing answer", () => {
    const answers = communityCardAnswers(
      { title: "River", communityContext: "  ", communityLocation: "" },
      copy,
    );
    expect(answers.description).toBeUndefined();
    expect(answers.place).toBeUndefined();
  });

  it("shows sizes as members and one member unchanged", () => {
    expect(
      SIZE_BANDS.map(
        (id) =>
          communityCardAnswers({ selectedCommunitySizeIds: [id] }, copy).size
            ?.label,
      ),
    ).toEqual([
      "1 member",
      "2 to 5 members",
      "6 to 15 members",
      "16 to 50 members",
      "51 to 100 members",
      "101 to 500 members",
      "More than 500 members",
    ]);
  });

  it("says where a community works for every scale", () => {
    expect(
      labels(
        communityCardAnswers({ selectedScaleIds: [...SCALES] }, copy).scales,
      ),
    ).toEqual([
      "Works locally",
      "Works regionally",
      "Works nationally",
      "Works globally",
    ]);
  });

  it("names every listed kind", () => {
    const kinds = communityCardAnswers(
      { selectedOrganizationTypeIds: [...KINDS] },
      copy,
    ).kinds;
    expect(kinds.map((kind) => kind.id)).toEqual([...KINDS]);
  });

  it("keeps typed kinds in their own words, main kind first", () => {
    const answers = communityCardAnswers(
      {
        selectedOrganizationTypeIds: ["own-main", "mutualAid", "own-other"],
        communityStructureChipSnapshots: {
          organizationTypes: [
            { id: "own-main", label: "Bike kitchen", state: "selected" },
          ],
          otherOrganizationTypes: [
            { id: "own-other", label: "Tool library", state: "selected" },
          ],
        },
      },
      copy,
    );
    expect(labels(answers.kinds)).toEqual([
      "Bike kitchen",
      "Mutual aid",
      "Tool library",
    ]);
  });

  it("uses the short setup labels and leaves out unticked ones", () => {
    const all = communityCardAnswers(
      { setupTraits: setupTraitsFromTickedIds(TRAIT_KEYS) },
      copy,
    );
    expect(labels(all.setup)).toEqual([
      "Member organizations",
      "Nonvoting workers",
      "Paid work",
      "Money held elsewhere",
      "Records about people",
      "Physical risk",
    ]);
    const one = communityCardAnswers(
      { setupTraits: { risky: true, records: false } },
      copy,
    );
    expect(labels(one.setup)).toEqual(["Physical risk"]);
  });
});
