import { describe, expect, it } from "vitest";
import {
  ruleExportToken,
  ruleExportTokenMatches,
} from "../../lib/server/ruleExportToken";

describe("ruleExportToken", () => {
  it("accepts the matching token and rejects another rule or token", () => {
    const pepper = "test-pepper-16chars";
    const token = ruleExportToken("rule-1", pepper);
    expect(ruleExportTokenMatches("rule-1", token, pepper)).toBe(true);
    expect(ruleExportTokenMatches("rule-2", token, pepper)).toBe(false);
    expect(ruleExportTokenMatches("rule-1", `${token}x`, pepper)).toBe(false);
    expect(ruleExportTokenMatches("rule-1", "", pepper)).toBe(false);
  });
});
