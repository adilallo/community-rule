import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  TEAM_RULE_SECTIONS,
  TEAM_RULE_TITLE,
  buildAdoptedTeamRule,
} from "../../lib/create/teamRule";
import { RULE_VISIBILITY } from "../../lib/publishedRuleAccess";

interface Row {
  title: string;
  visibility: string;
  seeded: boolean;
  userId: string | null;
  updatedAt: Date;
  document: unknown;
}

const table = vi.hoisted(() => ({ rows: [] as unknown[], down: false }));
const isDatabaseConfigured = vi.hoisted(() => vi.fn());

// Filters and sorts its rows as asked, so a test sees which Rule comes back.
vi.mock("../../lib/server/db", () => ({
  prisma: {
    publishedRule: {
      findFirst: async ({
        where,
        orderBy,
      }: {
        where: Partial<Row>;
        orderBy: Array<{ updatedAt?: "asc" | "desc" }>;
      }) => {
        if (table.down) throw new Error("db down");
        const newestFirst = orderBy[0].updatedAt === "desc" ? 1 : -1;
        const found = (table.rows as Row[])
          .filter((row) =>
            Object.entries(where).every(
              ([key, value]) => row[key as keyof Row] === value,
            ),
          )
          .sort((a, b) => newestFirst * (+b.updatedAt - +a.updatedAt));
        return found[0] ?? null;
      },
    },
  },
}));
vi.mock("../../lib/server/env", () => ({ isDatabaseConfigured }));

import { loadStoredTeamRuleSections } from "../../lib/server/teamRule";

const TEAM_ROW: Row = {
  title: TEAM_RULE_TITLE,
  visibility: RULE_VISIBILITY.public_and_featured,
  seeded: true,
  userId: null,
  updatedAt: new Date("2026-12-01"),
  document: buildAdoptedTeamRule().document,
};

/** Same title, listed and newer, with its own words. */
const OTHER_ROW: Row = {
  ...TEAM_ROW,
  updatedAt: new Date("2026-12-20"),
  document: {
    sections: [
      {
        categoryName: "Values",
        entries: [{ title: "Someone else's", body: "Not the team's words." }],
      },
    ],
  },
};

describe("loadStoredTeamRuleSections", () => {
  beforeEach(() => {
    table.rows = [];
    table.down = false;
    isDatabaseConfigured.mockReturnValue(true);
  });

  it("gives the team's stored Rule", async () => {
    table.rows = [TEAM_ROW];
    expect(await loadStoredTeamRuleSections()).toEqual(TEAM_RULE_SECTIONS);
  });

  it.each([
    ["was not seeded", { seeded: false }],
    ["was not seeded and has an owner", { seeded: false, userId: "member" }],
    ["is seeded but has an owner", { userId: "member" }],
  ])("ignores a newer featured Rule that %s", async (_name, change) => {
    const other = { ...OTHER_ROW, ...change };
    table.rows = [other, TEAM_ROW];
    expect(await loadStoredTeamRuleSections()).toEqual(TEAM_RULE_SECTIONS);
    table.rows = [other];
    expect(await loadStoredTeamRuleSections()).toBeNull();
  });

  it("gives nothing when the team's Rule is not listed", async () => {
    table.rows = [{ ...TEAM_ROW, visibility: RULE_VISIBILITY.shared_by_link }];
    expect(await loadStoredTeamRuleSections()).toBeNull();
  });

  it("gives nothing when the Rule is not stored or the database fails", async () => {
    expect(await loadStoredTeamRuleSections()).toBeNull();
    table.rows = [TEAM_ROW];
    table.down = true;
    expect(await loadStoredTeamRuleSections()).toBeNull();
    table.down = false;
    isDatabaseConfigured.mockReturnValue(false);
    expect(await loadStoredTeamRuleSections()).toBeNull();
  });
});
