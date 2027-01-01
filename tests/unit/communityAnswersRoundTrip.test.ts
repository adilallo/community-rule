import { describe, expect, it } from "vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { buildFacetQueryString } from "../../lib/create/buildFacetQueryString";
import { deckData } from "../../lib/create/deckData";
import { recommendDeck } from "../../lib/create/deckRecommend";
import {
  DECK_IDS,
  KINDS,
  SCALES,
  SIZE_BANDS,
  TRAIT_KEYS,
} from "../../lib/create/deckTypes";
import { groupAnswersFromCreateFlowState } from "../../lib/create/groupAnswers";
import { migrateLegacyCreateFlowState } from "../../lib/create/migrateLegacyCreateFlowState";
import { setupTraitsFromTickedIds } from "../../lib/create/setupTraits";
import { createFlowStateSchema } from "../../lib/server/validation/createFlowSchemas";
import structure from "../../messages/en/create/community/communityStructure.json";

/** The server's check, then the read every stored draft goes through. */
function saveAndReload(state: CreateFlowState): CreateFlowState {
  const saved = createFlowStateSchema.parse(JSON.parse(JSON.stringify(state)));
  return migrateLegacyCreateFlowState(JSON.parse(JSON.stringify(saved)));
}

function answersAfterReload(state: CreateFlowState) {
  return groupAnswersFromCreateFlowState(saveAndReload(state));
}

function recommendations(state: CreateFlowState) {
  const answers = groupAnswersFromCreateFlowState(state);
  return DECK_IDS.map((deck) =>
    recommendDeck(deckData(deck), answers).shown.map(
      ({ id, alternative }) => [id, alternative],
    ),
  );
}

const answered: CreateFlowState = {
  title: "River",
  communityContext: "Food and repairs for neighbors.",
  communityLocation: "Boulder, Colorado",
  selectedOrganizationTypeIds: ["mutualAid", "nonprofit"],
  selectedScaleIds: ["local"],
  selectedCommunitySizeIds: ["sixToFifteen"],
  selectedMaturityIds: ["earlyStage"],
  setupTraits: setupTraitsFromTickedIds([]),
};

describe("community answers after a save and reload", () => {
  it.each(KINDS)("keeps the kind %s as main kind and as another kind", (kind) => {
    const other = kind === "mutualAid" ? "nonprofit" : "mutualAid";
    expect(
      answersAfterReload({ selectedOrganizationTypeIds: [kind, other] }),
    ).toMatchObject({ mainKind: kind, otherKinds: [other] });
    expect(
      answersAfterReload({ selectedOrganizationTypeIds: [other, kind] }),
    ).toMatchObject({ mainKind: other, otherKinds: [kind] });
  });

  it.each(SCALES)("keeps the scale %s", (scale) => {
    expect(answersAfterReload({ selectedScaleIds: [scale] }).scale).toEqual([
      scale,
    ]);
  });

  it.each(SIZE_BANDS)("keeps the size %s", (size) => {
    expect(answersAfterReload({ selectedCommunitySizeIds: [size] }).size).toBe(
      size,
    );
  });

  it.each(structure.maturityOptions)("keeps the maturity $id", ({ id }) => {
    expect(answersAfterReload({ selectedMaturityIds: [id] }).stage).toBe(id);
  });

  it.each(TRAIT_KEYS)("keeps the setup answer %s and the unticked five", (key) => {
    const setupTraits = setupTraitsFromTickedIds([key]);
    expect(answersAfterReload({ setupTraits }).traits).toEqual(setupTraits);
  });

  it("keeps the texts and recommends the same cards", () => {
    const reloaded = saveAndReload(answered);
    expect(reloaded).toMatchObject(answered);
    expect(buildFacetQueryString(reloaded)).toBe(
      buildFacetQueryString(answered),
    );
    expect(recommendations(reloaded)).toEqual(recommendations(answered));
  });

  it.each<[string, Partial<CreateFlowState>]>([
    ["kind", { selectedOrganizationTypeIds: ["workersCoop"] }],
    ["scale", { selectedScaleIds: ["global"] }],
    ["size", { selectedCommunitySizeIds: ["overFiveHundred"] }],
    ["maturity", { selectedMaturityIds: ["established"] }],
    ["setup answer", { setupTraits: setupTraitsFromTickedIds(["risky"]) }],
  ])("recommends other cards after the %s changes", (_answer, change) => {
    expect(recommendations(saveAndReload({ ...answered, ...change }))).not.toEqual(
      recommendations(answered),
    );
  });
});
