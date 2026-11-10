import { describe, expect, it } from "vitest";
import {
  LISTED_PUBLISHED_RULE_WHERE,
  isListedPublishedRule,
} from "../../lib/publishedRuleAccess";
import { RULE_VISIBILITY } from "../../lib/ruleVisibility";

describe("isListedPublishedRule", () => {
  it("lists public and featured Rules only", () => {
    expect(
      isListedPublishedRule({ visibility: RULE_VISIBILITY.public_and_featured }),
    ).toBe(true);
    expect(
      isListedPublishedRule({ visibility: RULE_VISIBILITY.private }),
    ).toBe(false);
    expect(
      isListedPublishedRule({ visibility: RULE_VISIBILITY.shared_by_link }),
    ).toBe(false);
  });
});

describe("LISTED_PUBLISHED_RULE_WHERE", () => {
  it("matches public and featured rows", () => {
    expect(LISTED_PUBLISHED_RULE_WHERE).toEqual({
      visibility: RULE_VISIBILITY.public_and_featured,
    });
  });
});
