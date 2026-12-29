import type { PrismaClient } from "@prisma/client";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";

vi.mock("../../lib/server/db", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return {
    prisma: new PrismaClient({
      datasourceUrl: process.env.TEST_DATABASE_URL?.trim() || undefined,
      log: [],
    }),
  };
});

import { prisma } from "../../lib/server/db";
import type { PlaceRow } from "../../lib/server/placeList";
import { matchTypedPlaces } from "../../lib/server/placeMatch";
import { savePlaceList } from "../../lib/server/placeListStore";
import { plainPlaceName } from "../../lib/server/placeNames";
import { searchPlaces } from "../../lib/server/placeSearch";
import { savedRulePlace } from "../../lib/server/rulePlace";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

let nextId = 1001;
function row(
  label: string,
  population: number,
  parts: Partial<PlaceRow> = {},
): PlaceRow {
  const [name, state = null] = label.split(", ");
  return {
    id: (nextId += 1),
    label,
    name,
    county: null,
    state,
    country: "United States",
    population,
    search: plainPlaceName(name),
    ...parts,
  };
}

const FERNHILL = row("Fernhill, Colorado", 90_000, { county: "Alder County" });
const LIST = [
  FERNHILL,
  row("Fernhill, Oregon", 400),
  row("Fernhill, Montana", 1_200),
  row("Fernhill Springs, Texas", 15_000),
  row("Fernhill Park, Iowa", 8_000),
  row("Fernhill County, Colorado", 300_000, { county: "Fernhill County" }),
  row("Fernbury, Ohio", 700_000),
  row("Élan-Bourg, France", 5_000, { state: null, country: "France" }),
  row("St. Alder, Maine", 2_000),
];

const labels = async (text: string) =>
  (await searchPlaces(text))?.map((place) => place.label);
const listed = () => prisma.place.count({ where: { listed: true } });

/**
 * Loading and searching the place list. The file empties the `Place` table.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Places on Postgres", () => {
  const clear = () =>
    onThrowawayDatabase(prisma, databaseUrl, (tx) => tx.place.deleteMany());
  /** Writes to every Rule in the database, not only to this file's. */
  const matchAndWrite = () =>
    onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      matchTypedPlaces(tx as PrismaClient, { write: true }),
    );

  beforeEach(async () => {
    await clear();
  });

  afterAll(async () => {
    try {
      await clear();
    } finally {
      await prisma.$disconnect();
    }
  });

  it("matches a finished Rule's typed place once and touches nothing else", async () => {
    await savePlaceList(prisma, LIST);
    const before = new Date("2026-01-02T03:04:05.000Z");
    const add = (communityLocation: string) =>
      prisma.publishedRule.create({
        data: {
          title: "Fern Street Pantry",
          document: { communityLocation },
          communityLocation,
          updatedAt: before,
        },
      });
    const one = await add("fernhill, CO");
    const several = await add("Fernhill");
    const read = (id: string) =>
      prisma.publishedRule.findUniqueOrThrow({ where: { id } });
    try {
      const looked = await matchTypedPlaces(prisma);
      expect(looked.oneFits).toBeGreaterThan(0);
      expect(looked.written).toBe(0);
      expect(await read(one.id)).toEqual(one);

      await matchAndWrite();
      const matched = await read(one.id);
      expect(matched).toEqual({
        ...one,
        communityPlace: {
          id: FERNHILL.id,
          label: "fernhill, CO",
          name: "Fernhill",
          county: "Alder County",
          state: "Colorado",
          country: "United States",
        },
      });
      expect(savedRulePlace(matched)?.id).toBe(FERNHILL.id);
      expect(await read(several.id)).toEqual(several);

      const again = await matchAndWrite();
      expect(again.written).toBe(0);
      expect(await read(one.id)).toEqual(matched);
    } finally {
      await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
        tx.publishedRule.deleteMany({
          where: { id: { in: [one.id, several.id] } },
        }),
      );
    }
  });

  describe("load", () => {
    it("writes every place once and changes nothing the second time", async () => {
      expect(await savePlaceList(prisma, LIST)).toEqual({
        written: LIST.length,
        removed: 0,
      });
      expect(await savePlaceList(prisma, LIST)).toEqual({
        written: 0,
        removed: 0,
      });
      expect(
        await prisma.place.findUnique({ where: { id: FERNHILL.id } }),
      ).toEqual({ ...FERNHILL, listed: true });
    });

    it("keeps a place a newer list lacks, but no longer offers it", async () => {
      await savePlaceList(prisma, LIST);
      const newer = LIST.filter((place) => place !== FERNHILL).map((place) =>
        place.label === "Fernhill, Oregon"
          ? { ...place, population: 500 }
          : place,
      );
      expect(await savePlaceList(prisma, newer)).toEqual({
        written: 1,
        removed: 1,
      });
      expect(await labels("Fernhill, CO")).toEqual([
        "Fernhill County, Colorado",
      ]);
      expect(
        await prisma.place.findUnique({ where: { id: FERNHILL.id } }),
      ).toEqual({ ...FERNHILL, listed: false });

      expect(await savePlaceList(prisma, [...newer, FERNHILL])).toEqual({
        written: 1,
        removed: 0,
      });
      expect((await labels("Fernhill, CO"))?.[0]).toBe("Fernhill, Colorado");
    });

    it("keeps the old list when a load stops half way", async () => {
      await savePlaceList(prisma, LIST);
      const broken = [
        ...LIST.map((place) => ({ ...place, population: 1 })),
        row("Too many people, Ohio", 3_000_000_000),
      ];
      await expect(savePlaceList(prisma, broken)).rejects.toThrow();
      expect(await listed()).toBe(LIST.length);
      expect((await labels("fern"))?.[0]).toBe("Fernbury, Ohio");
    });

    it("refuses an empty or much shorter list unless it is meant", async () => {
      await savePlaceList(prisma, LIST);
      await expect(savePlaceList(prisma, [])).rejects.toThrow("empty");
      const half = LIST.slice(0, 4);
      await expect(savePlaceList(prisma, half)).rejects.toThrow(
        "The new list has 4 places, the one in use 9.",
      );
      expect(await listed()).toBe(LIST.length);
      await savePlaceList(prisma, half, { allowSmaller: true });
      expect(await listed()).toBe(4);
    });

    it("lets only one load run at a time", async () => {
      await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`
          SELECT pg_advisory_xact_lock(hashtext('place list'))::text`;
        await expect(savePlaceList(prisma, LIST)).rejects.toThrow(
          "Another load is running.",
        );
      });
      expect(await listed()).toBe(0);
    });
  });

  describe("search", () => {
    beforeEach(async () => {
      await savePlaceList(prisma, LIST);
    });

    it("gives at most four, the larger first", async () => {
      expect(await labels("fe")).toEqual([
        "Fernbury, Ohio",
        "Fernhill County, Colorado",
        "Fernhill, Colorado",
        "Fernhill Springs, Texas",
      ]);
    });

    it("puts exact names first once four letters are typed", async () => {
      expect(await labels("FERNHILL ")).toEqual([
        "Fernhill, Colorado",
        "Fernhill, Montana",
        "Fernhill, Oregon",
        "Fernhill County, Colorado",
      ]);
    });

    it("puts equal names in the United States first, then the larger", async () => {
      const abroad = { state: null, country: "France" };
      await savePlaceList(prisma, [
        ...LIST,
        row("Mossford, Iowa", 300),
        row("Mossford, Ohio", 700),
        row("Mossford, France", 60_000, abroad),
        row("Mossford Hill, Ohio", 90_000),
      ]);
      expect(await labels("Mossford")).toEqual([
        "Mossford, Ohio",
        "Mossford, Iowa",
        "Mossford, France",
        "Mossford Hill, Ohio",
      ]);
      expect(await labels("Mossford, France")).toEqual(["Mossford, France"]);
    });

    it("puts an exact name abroad before a longer one in the United States", async () => {
      const abroad = { state: null, country: "France" };
      await savePlaceList(prisma, [
        ...LIST,
        row("Mossford, France", 200, abroad),
        row("Mossford Bay, France", 90_000, abroad),
        row("Mossford Hill, Ohio", 5_000),
      ]);
      expect(await labels("Mossford")).toEqual([
        "Mossford, France",
        "Mossford Hill, Ohio",
        "Mossford Bay, France",
      ]);
    });

    it("offers Santa Cruz, California among larger ones abroad", async () => {
      await savePlaceList(prisma, [
        ...LIST,
        row("Santa Cruz, California", 62_000),
        ...["Philippines", "Chile", "Brazil", "Portugal", "Mexico"].map(
          (country, i) =>
            row(`Santa Cruz, ${country}`, 100_000 + i, {
              state: null,
              country,
            }),
        ),
      ]);
      const found = await labels("Santa Cruz");
      expect(found).toHaveLength(4);
      expect(found?.[0]).toBe("Santa Cruz, California");
    });

    it.each(["Alderton, Georgia", "Alderton Georgia"])(
      "puts the state before the country of the same name: %s",
      async (text) => {
        await savePlaceList(prisma, [
          ...LIST,
          row("Alderton, Georgia", 300),
          row("Alderton, Imereti", 50_000, { country: "Georgia" }),
        ]);
        expect(await labels(text)).toEqual([
          "Alderton, Georgia",
          "Alderton, Imereti",
        ]);
      },
    );

    it("gives what the page keeps and nothing else", async () => {
      expect((await searchPlaces("Fernhill, Colorado"))?.[0]).toEqual({
        id: FERNHILL.id,
        label: "Fernhill, Colorado",
        name: "Fernhill",
        county: "Alder County",
        state: "Colorado",
        country: "United States",
      });
    });

    it.each([
      "Fernhill, OR",
      "Fernhill, Oregon",
      "fernhill,oregon, usa",
      "Fernhill OR",
      "fernhill oregon",
    ])("finds a town by its state: %s", async (text) => {
      expect((await labels(text))?.[0]).toBe("Fernhill, Oregon");
    });

    it("gives only places in the state named after a comma", async () => {
      expect(await labels("Fernhill, Mont")).toEqual(["Fernhill, Montana"]);
      expect(await labels("Fernhill, Nevada")).toEqual([]);
    });

    it("ignores accents, hyphens and short forms", async () => {
      expect(await labels("elan bourg")).toEqual(["Élan-Bourg, France"]);
      expect(await labels("ÉLAN-B")).toEqual(["Élan-Bourg, France"]);
      expect(await labels("Saint Alder")).toEqual(["St. Alder, Maine"]);
      expect(await labels("st. alder")).toEqual(["St. Alder, Maine"]);
    });

    it.each([
      "Front Range",
      "%",
      "__",
      "''; --",
      "\u0000\u0000",
      "\ud800x",
      ",",
    ])("finds nothing for %j without failing", async (text) => {
      expect(await labels(text)).toEqual([]);
    });

    it("tells no match from a list that was never loaded", async () => {
      expect(await searchPlaces("Front Range")).toEqual([]);
      await clear();
      expect(await searchPlaces("Fernhill")).toBeNull();
    });
  });
});
