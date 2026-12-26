import { beforeEach, describe, expect, it, vi } from "vitest";

const findManyMock = vi.fn();
const findPlacesMock = vi.fn();

vi.mock("../../lib/server/db", () => ({
  prisma: {
    publishedRule: {
      findMany: (...args: unknown[]) => findManyMock(...args),
    },
    place: { findMany: (...args: unknown[]) => findPlacesMock(...args) },
  },
}));

import {
  aggregateRuleLaunchCounts,
  loadRuleLaunchCounts,
  type RuleCountPlace,
  type RuleCountRow,
} from "../../lib/server/ruleLaunchCounts";

const BOULDER = { id: 11, label: "Boulder, Colorado" };
const DENVER = { id: 12, label: "Denver, Colorado" };

let nextAccount = 0;

/** One Rule each from `accounts` different accounts. */
function fromAccounts(
  accounts: number,
  orgType: string | null,
  place: RuleCountPlace,
): RuleCountRow[] {
  return Array.from({ length: accounts }, () => ({
    orgType,
    place,
    userId: `account-${(nextAccount += 1)}`,
  }));
}

function fromOneAccount(
  rules: number,
  orgType: string,
  place: RuleCountPlace,
): RuleCountRow[] {
  const [row] = fromAccounts(1, orgType, place);
  return Array.from({ length: rules }, () => ({ ...row }));
}

function fromGuests(
  rules: number,
  orgType: string,
  place: RuleCountPlace,
): RuleCountRow[] {
  return Array.from({ length: rules }, () => ({
    orgType,
    place,
    userId: null,
  }));
}

function other(count: number) {
  return { orgType: null, place: null, count, folded: true };
}

function named(orgType: string | null, place: RuleCountPlace, count: number) {
  return { orgType, place, count, folded: false };
}

describe("aggregateRuleLaunchCounts", () => {
  it("returns no cells when nothing is finished", () => {
    expect(aggregateRuleLaunchCounts([])).toEqual({ finished: 0, cells: [] });
  });

  it("shows five accounts with one Rule each and folds four", () => {
    const counts = aggregateRuleLaunchCounts([
      ...fromAccounts(5, "mutualAid", BOULDER),
      ...fromAccounts(4, "nonprofit", DENVER),
    ]);
    expect(counts).toEqual({
      finished: 9,
      cells: [named("mutualAid", BOULDER, 5), other(4)],
    });
  });

  it("folds one account with five Rules", () => {
    const counts = aggregateRuleLaunchCounts(
      fromOneAccount(5, "mutualAid", BOULDER),
    );
    expect(counts).toEqual({ finished: 5, cells: [other(5)] });
  });

  it("folds five guest Rules", () => {
    const counts = aggregateRuleLaunchCounts(
      fromGuests(5, "mutualAid", BOULDER),
    );
    expect(counts).toEqual({ finished: 5, cells: [other(5)] });
  });

  it("does not let a guest Rule stand in for the fifth account", () => {
    const counts = aggregateRuleLaunchCounts([
      ...fromAccounts(4, "mutualAid", BOULDER),
      ...fromGuests(3, "mutualAid", BOULDER),
    ]);
    expect(counts.cells).toEqual([other(7)]);
  });

  it("counts Rules, not accounts, in a cell that is shown", () => {
    const counts = aggregateRuleLaunchCounts([
      ...fromAccounts(4, "mutualAid", BOULDER),
      ...fromOneAccount(3, "mutualAid", BOULDER),
      ...fromGuests(2, "mutualAid", BOULDER),
    ]);
    expect(counts.cells).toEqual([named("mutualAid", BOULDER, 9)]);
  });

  it("keeps Rules with no place in their own cell", () => {
    const counts = aggregateRuleLaunchCounts([
      ...fromAccounts(3, "mutualAid", null),
      ...fromAccounts(2, "mutualAid", null),
      ...fromAccounts(5, "mutualAid", BOULDER),
    ]);
    expect(counts.cells).toHaveLength(2);
    expect(counts.cells).toEqual(
      expect.arrayContaining([
        named("mutualAid", null, 5),
        named("mutualAid", BOULDER, 5),
      ]),
    );
  });

  it("joins a place by its number, and keeps two of one name apart", () => {
    const maine = { id: 77, label: "Portland, Maine" };
    const oregon = { id: 78, label: "Portland, Oregon" };
    const counts = aggregateRuleLaunchCounts([
      ...fromAccounts(6, "mutualAid", oregon),
      ...fromAccounts(5, "mutualAid", maine),
      ...fromAccounts(5, "nonprofit", oregon),
    ]);
    expect(counts.cells).toEqual([
      named("mutualAid", oregon, 6),
      named("mutualAid", maine, 5),
      named("nonprofit", oregon, 5),
    ]);
  });

  it("keeps people's own words in one cell, folded under five", () => {
    expect(
      aggregateRuleLaunchCounts(fromAccounts(5, "mutualAid", "notListed"))
        .cells,
    ).toEqual([named("mutualAid", "notListed", 5)]);
    expect(
      aggregateRuleLaunchCounts([
        ...fromAccounts(4, "mutualAid", "notListed"),
        ...fromAccounts(4, "mutualAid", null),
      ]).cells,
    ).toEqual([other(8)]);
  });
});

describe("loadRuleLaunchCounts", () => {
  type StoredRule = {
    id: string;
    userId: string | null;
    seeded: boolean;
    uneditedCopy: boolean;
    deletingSince: Date | null;
    orgType: string | null;
    communityLocation: string | null;
    communityPlace: unknown;
    document: Record<string, unknown>;
  };
  let stored: StoredRule[];

  function store(rule: Partial<StoredRule>) {
    const id = `rule-${stored.length + 1}`;
    stored.push({
      id,
      userId: `owner-${id}`,
      seeded: false,
      uneditedCopy: false,
      deletingSince: null,
      orgType: null,
      communityLocation: null,
      communityPlace: null,
      document: {},
      ...rule,
    });
  }

  beforeEach(() => {
    stored = [];
    findPlacesMock.mockReset().mockResolvedValue([BOULDER]);
    findManyMock.mockReset();
    findManyMock.mockImplementation(
      async ({ where = {} }: { where?: Partial<StoredRule> }) =>
        stored.filter((rule) =>
          Object.entries(where).every(
            ([column, value]) => rule[column as keyof StoredRule] === value,
          ),
        ),
    );
  });

  const picked = {
    ...BOULDER,
    name: "Boulder",
    county: "Boulder County",
    state: "Colorado",
    country: "United States",
  };
  const boulder = {
    orgType: "mutualAid",
    communityLocation: BOULDER.label,
    communityPlace: picked,
  };

  it("counts a place only while it names the Rule's text", async () => {
    for (let i = 0; i < 5; i += 1) {
      store(boulder);
      store({ ...boulder, communityLocation: "Our valley" });
      store({ ...boulder, communityPlace: null });
      store({ ...boulder, communityLocation: null });
    }
    expect((await loadRuleLaunchCounts()).cells).toEqual([
      named("mutualAid", "notListed", 10),
      named("mutualAid", BOULDER, 5),
      named("mutualAid", null, 5),
    ]);
  });

  it("joins Rules saved under two lists, by the newer list's label", async () => {
    const newer = "Boulder, Boulder County, Colorado";
    for (let i = 0; i < 3; i += 1) {
      store(boulder);
      store({
        ...boulder,
        communityLocation: newer,
        communityPlace: { ...picked, label: newer },
      });
    }
    findPlacesMock.mockResolvedValue([{ id: BOULDER.id, label: newer }]);
    expect((await loadRuleLaunchCounts()).cells).toEqual([
      named("mutualAid", { id: BOULDER.id, label: newer }, 6),
    ]);
  });

  it("leaves sample Rules out of the total and the five", async () => {
    for (let i = 0; i < 4; i += 1) store({ ...boulder, document: boulder });
    store({ ...boulder, document: boulder, seeded: true });
    expect(await loadRuleLaunchCounts()).toEqual({
      finished: 4,
      cells: [other(4)],
    });
  });

  it("leaves out a Rule that is being deleted", async () => {
    for (let i = 0; i < 4; i += 1) store({ ...boulder, document: boulder });
    store({ ...boulder, document: boulder, deletingSince: new Date() });
    store({ deletingSince: new Date() });
    expect(await loadRuleLaunchCounts()).toEqual({
      finished: 4,
      cells: [other(4)],
    });
  });

  it("leaves out a marked copy, whatever its type and place say", async () => {
    for (let i = 0; i < 4; i += 1) store({ ...boulder, document: boulder });
    store({ ...boulder, document: boulder, uneditedCopy: true });
    store({ document: { sections: [] }, uneditedCopy: true });
    expect(await loadRuleLaunchCounts()).toEqual({
      finished: 4,
      cells: [other(4)],
    });
  });

  it("leaves out an unmarked duplicate, whose type and place are only in its document", async () => {
    for (let i = 0; i < 5; i += 1) store({ ...boulder, document: boulder });
    store({ document: boulder });
    store({ document: { communityLocation: BOULDER.label } });
    expect(await loadRuleLaunchCounts()).toEqual({
      finished: 5,
      cells: [named("mutualAid", BOULDER, 5)],
    });
  });

  it("keeps a group's own Rule that gave neither type nor place", async () => {
    store({ document: { sections: [] } });
    expect(await loadRuleLaunchCounts()).toEqual({
      finished: 1,
      cells: [other(1)],
    });
  });
});
