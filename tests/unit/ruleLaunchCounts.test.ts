import { beforeEach, describe, expect, it, vi } from "vitest";

const findManyMock = vi.fn();

vi.mock("../../lib/server/db", () => ({
  prisma: {
    publishedRule: {
      findMany: (...args: unknown[]) => findManyMock(...args),
    },
  },
}));

import {
  aggregateRuleLaunchCounts,
  loadRuleLaunchCounts,
  type RuleCountRow,
} from "../../lib/server/ruleLaunchCounts";

let nextAccount = 0;

/** One Rule each from `accounts` different accounts. */
function fromAccounts(
  accounts: number,
  orgType: string | null,
  place: string | null,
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
  place: string,
): RuleCountRow[] {
  const [row] = fromAccounts(1, orgType, place);
  return Array.from({ length: rules }, () => ({ ...row }));
}

function fromGuests(
  rules: number,
  orgType: string,
  place: string,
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

function named(orgType: string | null, place: string | null, count: number) {
  return { orgType, place, count, folded: false };
}

describe("aggregateRuleLaunchCounts", () => {
  it("returns no cells when nothing is finished", () => {
    expect(aggregateRuleLaunchCounts([])).toEqual({ finished: 0, cells: [] });
  });

  it("shows five accounts with one Rule each and folds four", () => {
    const counts = aggregateRuleLaunchCounts([
      ...fromAccounts(5, "mutualAid", "Boulder"),
      ...fromAccounts(4, "nonprofit", "Denver"),
    ]);
    expect(counts).toEqual({
      finished: 9,
      cells: [named("mutualAid", "Boulder", 5), other(4)],
    });
  });

  it("folds one account with five Rules", () => {
    const counts = aggregateRuleLaunchCounts(
      fromOneAccount(5, "mutualAid", "Boulder"),
    );
    expect(counts).toEqual({ finished: 5, cells: [other(5)] });
  });

  it("folds five guest Rules", () => {
    const counts = aggregateRuleLaunchCounts(
      fromGuests(5, "mutualAid", "Boulder"),
    );
    expect(counts).toEqual({ finished: 5, cells: [other(5)] });
  });

  it("does not let a guest Rule stand in for the fifth account", () => {
    const counts = aggregateRuleLaunchCounts([
      ...fromAccounts(4, "mutualAid", "Boulder"),
      ...fromGuests(3, "mutualAid", "Boulder"),
    ]);
    expect(counts.cells).toEqual([other(7)]);
  });

  it("counts Rules, not accounts, in a cell that is shown", () => {
    const counts = aggregateRuleLaunchCounts([
      ...fromAccounts(4, "mutualAid", "Boulder"),
      ...fromOneAccount(3, "mutualAid", "Boulder"),
      ...fromGuests(2, "mutualAid", "Boulder"),
    ]);
    expect(counts.cells).toEqual([named("mutualAid", "Boulder", 9)]);
  });

  it("keeps Rules with no place in their own cell", () => {
    const counts = aggregateRuleLaunchCounts([
      ...fromAccounts(3, "mutualAid", null),
      ...fromAccounts(2, "mutualAid", "  "),
      ...fromAccounts(5, "mutualAid", "Boulder, CO"),
    ]);
    expect(counts.cells).toHaveLength(2);
    expect(counts.cells).toEqual(
      expect.arrayContaining([
        named("mutualAid", null, 5),
        named("mutualAid", "Boulder, CO", 5),
      ]),
    );
  });

  describe("places", () => {
    it("joins a plain city with the one state it is stored with", () => {
      const counts = aggregateRuleLaunchCounts([
        ...fromAccounts(1, "mutualAid", "Boulder"),
        ...fromAccounts(1, "mutualAid", " boulder "),
        ...fromAccounts(1, "mutualAid", "Boulder, CO"),
        ...fromAccounts(1, "mutualAid", "Boulder, Colo."),
        ...fromAccounts(1, "mutualAid", "boulder,colorado"),
      ]);
      expect(counts.cells).toEqual([named("mutualAid", "Boulder, CO", 5)]);
    });

    it("uses one name for a place across group types", () => {
      const counts = aggregateRuleLaunchCounts([
        ...fromAccounts(6, "mutualAid", "Boulder"),
        ...fromAccounts(5, "nonprofit", "Boulder, CO"),
      ]);
      expect(counts.cells).toEqual([
        named("mutualAid", "Boulder, CO", 6),
        named("nonprofit", "Boulder, CO", 5),
      ]);
    });

    it("keeps two Portlands apart, and a plain Portland on its own", () => {
      const counts = aggregateRuleLaunchCounts([
        ...fromAccounts(7, "mutualAid", "Portland, OR"),
        ...fromAccounts(6, "mutualAid", "Portland, Maine"),
        ...fromAccounts(5, "mutualAid", "Portland"),
      ]);
      expect(counts.cells).toEqual([
        named("mutualAid", "Portland, OR", 7),
        named("mutualAid", "Portland, Maine", 6),
        named("mutualAid", "Portland", 5),
      ]);
    });

    it("does not join a plain city that is also stored with a region outside the US", () => {
      const counts = aggregateRuleLaunchCounts([
        ...fromAccounts(7, "mutualAid", "Vancouver, WA"),
        ...fromAccounts(6, "mutualAid", "Vancouver, BC"),
        ...fromAccounts(5, "mutualAid", "Vancouver"),
      ]);
      expect(counts.cells.map((cell) => cell.count)).toEqual([7, 6, 5]);
    });

    it("does not let a guest's state split a city", () => {
      const counts = aggregateRuleLaunchCounts([
        ...fromGuests(1, "mutualAid", "Boulder, MT"),
        ...fromAccounts(3, "mutualAid", "Boulder"),
        ...fromAccounts(2, "mutualAid", "Boulder, CO"),
      ]);
      expect(counts).toEqual({
        finished: 6,
        cells: [named("mutualAid", "Boulder, CO", 5), other(1)],
      });
    });

    it("lets an account's state split a city", () => {
      const counts = aggregateRuleLaunchCounts([
        ...fromAccounts(1, "mutualAid", "Boulder, MT"),
        ...fromAccounts(6, "mutualAid", "Boulder"),
        ...fromAccounts(5, "mutualAid", "Boulder, CO"),
      ]);
      expect(counts.cells).toEqual([
        named("mutualAid", "Boulder", 6),
        named("mutualAid", "Boulder, CO", 5),
        other(1),
      ]);
    });

    it("does not join a plain city to a state only a guest wrote", () => {
      const counts = aggregateRuleLaunchCounts([
        ...fromGuests(1, "mutualAid", "Boulder, CO"),
        ...fromAccounts(5, "mutualAid", "Boulder"),
      ]);
      expect(counts.cells).toEqual([
        named("mutualAid", "Boulder", 5),
        other(1),
      ]);
    });

    it("counts a guest's plain city in the state accounts wrote", () => {
      const counts = aggregateRuleLaunchCounts([
        ...fromGuests(1, "mutualAid", "Boulder"),
        ...fromAccounts(5, "mutualAid", "Boulder, CO"),
      ]);
      expect(counts.cells).toEqual([named("mutualAid", "Boulder, CO", 6)]);
    });

    it("shows an account's spelling, not a guest's", () => {
      const counts = aggregateRuleLaunchCounts([
        ...fromGuests(1, "mutualAid", "BOULDER, colorado"),
        ...fromAccounts(6, "mutualAid", "Boulder, CO"),
        ...fromGuests(1, "nonprofit", "dENVER"),
        ...fromAccounts(5, "nonprofit", "Denver"),
      ]);
      expect(counts.cells).toEqual([
        named("mutualAid", "Boulder, CO", 7),
        named("nonprofit", "Denver", 6),
      ]);
    });

    it("does not read a plain state name as the city", () => {
      const counts = aggregateRuleLaunchCounts([
        ...fromAccounts(6, "mutualAid", "Washington, D.C."),
        ...fromAccounts(5, "mutualAid", "Washington"),
      ]);
      expect(counts.cells).toEqual([
        named("mutualAid", "Washington, D.C.", 6),
        named("mutualAid", "Washington", 5),
      ]);
    });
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
      document: {},
      ...rule,
    });
  }

  beforeEach(() => {
    stored = [];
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

  const boulder = { orgType: "mutualAid", communityLocation: "Boulder, CO" };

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

  it("does not let a marked copy decide which state a city is in", async () => {
    const montana = { orgType: "mutualAid", communityLocation: "Boulder, MT" };
    store({ ...montana, document: montana, uneditedCopy: true });
    store({ orgType: "mutualAid", communityLocation: "Boulder" });
    for (let i = 0; i < 4; i += 1) store({ ...boulder, document: boulder });
    expect(await loadRuleLaunchCounts()).toEqual({
      finished: 5,
      cells: [named("mutualAid", "Boulder, CO", 5)],
    });
  });

  it("leaves out an unmarked duplicate, whose type and place are only in its document", async () => {
    for (let i = 0; i < 5; i += 1) store({ ...boulder, document: boulder });
    store({ document: boulder });
    store({ document: { communityLocation: "Boulder, CO" } });
    expect(await loadRuleLaunchCounts()).toEqual({
      finished: 5,
      cells: [named("mutualAid", "Boulder, CO", 5)],
    });
  });

  it("does not let a sample or a duplicate join a plain city to a state", async () => {
    for (let i = 0; i < 5; i += 1) {
      store({ orgType: "mutualAid", communityLocation: "Boulder" });
    }
    store({ ...boulder, document: boulder, seeded: true });
    store({ document: boulder });
    expect(await loadRuleLaunchCounts()).toEqual({
      finished: 5,
      cells: [named("mutualAid", "Boulder", 5)],
    });
  });

  it("does not let a sample or a duplicate split a city", async () => {
    const montana = { orgType: "mutualAid", communityLocation: "Boulder, MT" };
    store({ ...montana, document: montana, seeded: true });
    store({ document: montana });
    store({ orgType: "mutualAid", communityLocation: "Boulder" });
    for (let i = 0; i < 4; i += 1) store({ ...boulder, document: boulder });
    expect(await loadRuleLaunchCounts()).toEqual({
      finished: 5,
      cells: [named("mutualAid", "Boulder, CO", 5)],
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
