import { describe, it, expect } from "vitest";
import { buildFacetQueryString } from "../../lib/create/buildFacetQueryString";
import { TYPED_ORG_TYPE_MARKER } from "../../lib/create/deckTypes";
import {
  groupAnswersFromCreateFlowState,
  groupAnswersFromRequestedFacets,
} from "../../lib/create/groupAnswers";
import { parseRequestedFacetsFromSearchParams } from "../../lib/server/validation/methodFacetsSchemas";

describe("buildFacetQueryString", () => {
  it("maps community chip ids to facet.* query params", () => {
    const qs = buildFacetQueryString({
      selectedCommunitySizeIds: ["2"],
      selectedOrganizationTypeIds: ["3"],
      selectedScaleIds: ["1"],
      selectedMaturityIds: ["1"],
    });
    const params = new URLSearchParams(qs);
    expect(params.get("facet.size")).toBe("twoToFive");
    expect(params.get("facet.orgType")).toBe("openSource");
    expect(params.get("facet.scale")).toBe("local");
    expect(params.get("facet.maturity")).toBe("earlyStage");
  });

  it("returns empty string when no selections", () => {
    expect(buildFacetQueryString({})).toBe("");
  });

  it("keeps a catalog other kind from becoming the main kind when the main kind was typed", () => {
    const state = {
      selectedCommunitySizeIds: ["sixToTwelve"],
      selectedOrganizationTypeIds: ["custom-tenants-union", "workersCoop"],
    };
    const params = new URLSearchParams(buildFacetQueryString(state));
    expect(params.getAll("facet.orgType")).toEqual([
      TYPED_ORG_TYPE_MARKER,
      "workersCoop",
    ]);
    const fromState = groupAnswersFromCreateFlowState(state);
    const fromQuery = groupAnswersFromRequestedFacets(
      parseRequestedFacetsFromSearchParams(params),
    );
    expect(fromQuery.mainKind).toBeNull();
    expect(fromQuery.otherKinds).toEqual(["workersCoop"]);
    expect(fromQuery.mainKind).toBe(fromState.mainKind);
    expect(fromQuery.otherKinds).toEqual(fromState.otherKinds);
  });

  it("does not mark a catalog main kind", () => {
    const params = new URLSearchParams(
      buildFacetQueryString({
        selectedOrganizationTypeIds: ["workersCoop", "nonprofit"],
      }),
    );
    expect(params.getAll("facet.orgType")).toEqual([
      "workersCoop",
      "nonprofit",
    ]);
  });
});
