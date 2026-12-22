import { describe, expect, it } from "vitest";
import { templateRecommendedSizeLine } from "../../lib/create/templateRecommendedSize";

const copy = {
  recommendedSize: "For {range} members.",
  recommendedSizeOne: "For one member.",
  recommendedSizeMoreThan: "For more than 100 members.",
};

describe("templateRecommendedSizeLine", () => {
  it("opens Consensus with For 2 to 12 members", () => {
    expect(templateRecommendedSizeLine("consensus", copy)).toBe(
      "For 2 to 12 members.",
    );
  });
});
