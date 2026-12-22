import { describe, expect, it } from "vitest";
import {
  CREATE_FLOW_BADGE_OPTION_MAX_CHARS,
  CREATE_FLOW_CARD_PART_MAX_CHARS,
  CREATE_FLOW_CITY_MAX_CHARS,
  CREATE_FLOW_DESCRIPTION_MAX_CHARS,
  CREATE_FLOW_VALUE_TEXT_MAX_CHARS,
  clampCreateFlowField,
} from "../../lib/create/createFlowFieldLimits";
import { isCommunityContextStepBlocked } from "../../app/(app)/create/utils/createFlowFooterLabels";

describe("createFlowFieldLimits", () => {
  it("matches server city and description caps of 200", () => {
    expect(CREATE_FLOW_CITY_MAX_CHARS).toBe(200);
    expect(CREATE_FLOW_DESCRIPTION_MAX_CHARS).toBe(200);
  });

  it("matches server value and card-part caps of 8000", () => {
    expect(CREATE_FLOW_VALUE_TEXT_MAX_CHARS).toBe(8000);
    expect(CREATE_FLOW_CARD_PART_MAX_CHARS).toBe(8000);
  });

  it("caps badge options at 200", () => {
    expect(CREATE_FLOW_BADGE_OPTION_MAX_CHARS).toBe(200);
  });

  it("clamps pasted text instead of leaving an over-long value", () => {
    expect(clampCreateFlowField("abcd", 3)).toBe("abc");
    expect(clampCreateFlowField("ab", 3)).toBe("ab");
  });
});

describe("isCommunityContextStepBlocked", () => {
  it("blocks Confirm description when either field is over 200", () => {
    expect(
      isCommunityContextStepBlocked(
        "community-context",
        "x".repeat(201),
        "Denver",
      ),
    ).toBe(true);
    expect(
      isCommunityContextStepBlocked(
        "community-context",
        "We cook",
        "x".repeat(201),
      ),
    ).toBe(true);
    expect(
      isCommunityContextStepBlocked(
        "community-context",
        "x".repeat(200),
        "x".repeat(200),
      ),
    ).toBe(false);
    expect(
      isCommunityContextStepBlocked("community-name", "x".repeat(201), ""),
    ).toBe(false);
  });
});
