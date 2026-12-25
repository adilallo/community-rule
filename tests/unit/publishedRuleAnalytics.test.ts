import { describe, expect, it } from "vitest";
import {
  isOlderDuplicate,
  publishedRuleAnalyticsFromDocument,
  publishedRuleAnalyticsFromState,
} from "../../lib/create/publishedRuleAnalytics";

describe("publishedRuleAnalyticsFromDocument", () => {
  it("reads place and a canonical group type", () => {
    expect(
      publishedRuleAnalyticsFromDocument({
        communityLocation: "  Boulder  ",
        orgType: "mutualAid",
      }),
    ).toEqual({ communityLocation: "Boulder", orgType: "mutualAid" });
  });

  it("drops unknown types and empty place", () => {
    expect(
      publishedRuleAnalyticsFromDocument({
        communityLocation: "   ",
        orgType: "not-a-kind",
      }),
    ).toEqual({ communityLocation: null, orgType: null });
  });
});

describe("publishedRuleAnalyticsFromState", () => {
  it("takes place from the description field and the main group type", () => {
    expect(
      publishedRuleAnalyticsFromState({
        communityLocation: "Denver",
        selectedOrganizationTypeIds: ["mutualAid", "nonprofit"],
      }),
    ).toEqual({ communityLocation: "Denver", orgType: "mutualAid" });
  });

  it("records a catalog other kind when the main kind was typed", () => {
    expect(
      publishedRuleAnalyticsFromState({
        selectedOrganizationTypeIds: ["custom-tenants-union", "workersCoop"],
      }),
    ).toEqual({ orgType: "workersCoop" });
  });
});

describe("isOlderDuplicate", () => {
  const blank = { orgType: null, communityLocation: null };

  it.each([
    ["type", { orgType: "mutualAid" }],
    ["place", { communityLocation: "Denver" }],
  ])("is true when only the document has a %s", (_name, document) => {
    expect(isOlderDuplicate({ ...blank, document })).toBe(true);
  });

  it.each([
    ["nothing is stored in either", { ...blank, document: { sections: [] } }],
    ["the document cannot be read", { ...blank, document: null }],
    [
      "a column is filled",
      { ...blank, orgType: "mutualAid", document: { orgType: "mutualAid" } },
    ],
  ])("is false when %s", (_name, stored) => {
    expect(isOlderDuplicate(stored)).toBe(false);
  });
});
