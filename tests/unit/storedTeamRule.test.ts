import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEAM_RULE_SECTIONS,
  TEAM_RULE_TITLE,
  buildAdoptedTeamRule,
} from "../../lib/create/teamRule";
import { LISTED_PUBLISHED_RULE_WHERE } from "../../lib/publishedRuleAccess";

const findFirst = vi.hoisted(() => vi.fn());
const isDatabaseConfigured = vi.hoisted(() => vi.fn());

vi.mock("../../lib/server/db", () => ({
  prisma: { publishedRule: { findFirst } },
}));
vi.mock("../../lib/server/env", () => ({ isDatabaseConfigured }));

import { loadStoredTeamRuleSections } from "../../lib/server/teamRule";

describe("loadStoredTeamRuleSections", () => {
  beforeEach(() => {
    findFirst.mockReset();
    isDatabaseConfigured.mockReturnValue(true);
  });

  it("reads only a listed Rule with the team's title", async () => {
    findFirst.mockResolvedValue({ document: buildAdoptedTeamRule().document });
    expect(await loadStoredTeamRuleSections()).toEqual(TEAM_RULE_SECTIONS);
    expect(findFirst.mock.calls[0][0].where).toEqual({
      ...LISTED_PUBLISHED_RULE_WHERE,
      title: TEAM_RULE_TITLE,
    });
  });

  it("gives nothing when the Rule is not stored or the database fails", async () => {
    findFirst.mockResolvedValue(null);
    expect(await loadStoredTeamRuleSections()).toBeNull();
    findFirst.mockRejectedValue(new Error("db down"));
    expect(await loadStoredTeamRuleSections()).toBeNull();
    isDatabaseConfigured.mockReturnValue(false);
    expect(await loadStoredTeamRuleSections()).toBeNull();
  });
});
