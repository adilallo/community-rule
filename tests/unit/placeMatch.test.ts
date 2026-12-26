import type { PrismaClient } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";
import { matchTypedPlaces } from "../../lib/server/placeMatch";
import { plainPlaceName } from "../../lib/server/placeNames";

type Region = { county?: string; state?: string; country?: string };

const place = (
  id: number,
  name: string,
  { county, state, country = "United States" }: Region,
) => ({
  id,
  name,
  county: county ?? null,
  state: state ?? null,
  country,
  label: [name, state ?? country].join(", "),
  search: plainPlaceName(name),
});

const LIST = [
  place(1, "Fernhill", { county: "Alder County", state: "Colorado" }),
  place(2, "Fernhill", { state: "Oregon" }),
  place(3, "Fernhill City", { state: "Colorado" }),
  place(4, "Colorado", { state: "Paraná", country: "Brazil" }),
  place(5, "Delaware", { county: "Delaware County", state: "Ohio" }),
  place(6, "Delaware", { state: "Delaware" }),
  place(7, "Alderburg", { state: "State of Alderburg", country: "Germany" }),
  place(8, "Two Ferns", { county: "Ash County", state: "Iowa" }),
  place(9, "Two Ferns", { county: "Elm County", state: "Iowa" }),
  place(10, "Élan-Bourg", { country: "France" }),
  place(11, "Colorado", { state: "Colorado" }),
  place(12, "Usa", { state: "Oita", country: "Japan" }),
  place(13, "Usagara", { country: "Tanzania" }),
];

/** Rules with these texts, and what a write would store. */
function database(texts: string[], list = LIST) {
  const stored: Array<{ place: { id: number; label: string }; rule: string }> =
    [];
  const prisma = {
    $queryRaw: async () =>
      texts.map((text, i) => ({ id: `rule-${i}`, text, matched: false })),
    $executeRaw: vi.fn(async (_sql: unknown, json: string, rule: string) => {
      stored.push({ place: JSON.parse(json), rule });
      return 1;
    }),
    place: {
      findMany: async ({ where }: { where: { search: { in: string[] } } }) =>
        list.filter(({ search }) => where.search.in.includes(search)),
      findFirst: async () => list[0] ?? null,
      count: async ({ where }: { where: { search: { startsWith: string } } }) =>
        list.filter(({ search }) => search.startsWith(where.search.startsWith))
          .length,
    },
  };
  return { prisma: prisma as unknown as PrismaClient, stored };
}

describe("matchTypedPlaces", () => {
  it.each([
    ["Fernhill, CO", 1],
    ["fernhill colorado", 1],
    ["Fernhill, Alder County, Colorado, USA", 1],
    ["Fernhill OR", 2],
    ["Fernhill City", 3],
    ["Colorado, USA", 11],
    ["Delaware, OH", 5],
    ["Alderburg", 7],
    ["Alderburg, Germany", 7],
    ["elan bourg", 10],
  ])("matches %j, which fits one place", async (text, id) => {
    const { prisma, stored } = database([text]);
    const counts = await matchTypedPlaces(prisma, { write: true });
    expect(counts).toMatchObject({ oneFits: 1, written: 1 });
    expect(stored).toEqual([
      {
        rule: "rule-0",
        place: expect.objectContaining({ id, label: text }),
      },
    ]);
  });

  it.each([
    ["Fernhill", "severalFit"],
    ["Two Ferns, Iowa", "severalFit"],
    ["Colorado", "severalFit"],
    ["Delaware", "severalFit"],
    ["Delaware, USA", "severalFit"],
    ["USA", "severalFit"],
    ["Colorado, CO", "noneFits"],
    ["Fernhill, Colo", "noneFits"],
    ["Fernhill, Nevada", "noneFits"],
    ["Fernh", "noneFits"],
    ["Fernhill and Alderburg", "noneFits"],
    ["online", "noneFits"],
    [",", "noneFits"],
  ] as const)("leaves %j alone: %s", async (text, count) => {
    const { prisma, stored } = database([text]);
    const counts = await matchTypedPlaces(prisma, { write: true });
    expect(counts).toMatchObject({ [count]: 1, oneFits: 0, written: 0 });
    expect(stored).toEqual([]);
  });

  it("only counts when it is not told to write", async () => {
    const { prisma, stored } = database([
      "Fernhill, CO",
      "Fernhill, CO",
      "Fernhill",
      "online",
    ]);
    expect(await matchTypedPlaces(prisma)).toEqual({
      typed: 4,
      alreadyMatched: 0,
      oneFits: 2,
      severalFit: 1,
      noneFits: 1,
      written: 0,
    });
    expect(stored).toEqual([]);
  });

  it("stops when no list is loaded", async () => {
    const { prisma } = database(["Fernhill, CO"], []);
    await expect(matchTypedPlaces(prisma, { write: true })).rejects.toThrow(
      "The list of places is not loaded.",
    );
  });
});
