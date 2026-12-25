import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  communityAnswersPatch,
  communityCardAnswers,
} from "../../lib/create/communityCardAnswers";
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
      "6 to 12 members",
      "13 to 100 members",
      "More than 100 members",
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

describe("communityAnswersPatch", () => {
  const state: CreateFlowState = {
    selectedOrganizationTypeIds: ["mutualAid", "nonprofit"],
    selectedScaleIds: ["local"],
    selectedMaturityIds: ["earlyStage"],
    communityStructureChipSnapshots: {
      organizationTypes: [
        { id: "mutualAid", label: "Mutual aid", state: "selected" },
        { id: "nonprofit", label: "Nonprofit", state: "unselected" },
      ],
      otherOrganizationTypes: [
        { id: "mutualAid", label: "Mutual aid", state: "unselected" },
        { id: "nonprofit", label: "Nonprofit", state: "selected" },
      ],
      scale: [
        { id: "local", label: "Local", state: "selected" },
        { id: "regional", label: "Regional", state: "unselected" },
      ],
      maturity: [
        { id: "earlyStage", label: "Just starting", state: "selected" },
        { id: "established", label: "Established", state: "unselected" },
      ],
    },
  };

  function pickedRows(
    patch: Partial<CreateFlowState>,
    group: "organizationTypes" | "otherOrganizationTypes" | "scale" | "maturity",
  ) {
    return patch.communityStructureChipSnapshots?.[group]
      ?.filter((row) => row.state === "selected")
      .map((row) => row.id);
  }

  it("moves an other kind to the main kind without keeping it twice", () => {
    const patch = communityAnswersPatch(state, {
      kinds: ["nonprofit", "nonprofit"],
    });
    expect(patch.selectedOrganizationTypeIds).toEqual(["nonprofit"]);
    expect(pickedRows(patch, "organizationTypes")).toEqual(["nonprofit"]);
    expect(pickedRows(patch, "otherOrganizationTypes")).toEqual([]);
  });

  it("changes scale and maturity in the ids and the saved chip rows", () => {
    const patch = communityAnswersPatch(state, {
      scales: ["regional"],
      maturity: "established",
    });
    expect(patch.selectedScaleIds).toEqual(["regional"]);
    expect(patch.selectedMaturityIds).toEqual(["established"]);
    expect(pickedRows(patch, "scale")).toEqual(["regional"]);
    expect(pickedRows(patch, "maturity")).toEqual(["established"]);
    expect(patch).not.toHaveProperty("selectedOrganizationTypeIds");
  });

  it("leaves a kind the person is still typing as it is", () => {
    const typing = { id: "own", label: "", state: "custom" };
    const patch = communityAnswersPatch(
      { communityStructureChipSnapshots: { otherOrganizationTypes: [typing] } },
      { kinds: ["mutualAid"] },
    );
    expect(
      patch.communityStructureChipSnapshots?.otherOrganizationTypes,
    ).toEqual([typing]);
  });

  it("writes only the ids when the draft holds no chip rows", () => {
    expect(communityAnswersPatch({}, { scales: ["global"] })).toEqual({
      selectedScaleIds: ["global"],
    });
  });
});
