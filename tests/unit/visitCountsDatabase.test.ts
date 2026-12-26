import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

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
import {
  countVisit,
  loadVisitCounts,
  NAMED_SITES_PER_WEEK,
} from "../../lib/server/visitCounts";

const SUNDAY_EVENING = "2031-02-09T23:30:00-07:00";
const MONDAY_MORNING = "2031-02-10T00:30:00-07:00";

/**
 * How visits add up in stored rows. Skipped unless TEST_DATABASE_URL is set
 * (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Visit totals on Postgres", () => {
  /** Empties both tables, so it first asks this same client where it is. */
  const clear = async () => {
    const { hostname, port, pathname, searchParams } = new URL(databaseUrl);
    const [{ name }] = await prisma.$queryRaw<{ name: string }[]>`
      SELECT current_database()::text AS name`;
    if (
      (hostname !== "127.0.0.1" && hostname !== "localhost") ||
      searchParams.has("host") ||
      // The port of the development database in docker-compose.yml.
      port === "" ||
      port === "5432" ||
      name !== pathname.slice(1)
    ) {
      throw new Error(
        "TEST_DATABASE_URL must name a throwaway database on this machine, on a port other than 5432.",
      );
    }
    await prisma.pageVisitCount.deleteMany();
    await prisma.outsideSiteCount.deleteMany();
  };
  const clock = (at: string) => vi.setSystemTime(new Date(at));

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    clock(MONDAY_MORNING);
    await clear();
  });

  afterEach(() => vi.useRealTimers());

  afterAll(async () => {
    await clear();
    await prisma.$disconnect();
  });

  it("counts visits at the same moment, and loses none", async () => {
    await Promise.all(
      Array.from({ length: 40 }, () =>
        countVisit("/learn", "news.example.com"),
      ),
    );
    expect(await loadVisitCounts()).toMatchObject({
      pages: [{ page: "/learn", days: [40, 0, 0, 0, 0, 0, 0], visits: 40 }],
      sites: [{ site: "news.example.com", visits: 40 }],
    });
  });

  it("splits days and weeks at midnight in Denver", async () => {
    clock(SUNDAY_EVENING);
    await countVisit("/", "news.example.com");
    expect(await loadVisitCounts()).toMatchObject({
      weekStart: "2031-02-03",
      earlierWeek: null,
      laterWeek: null,
    });

    clock(MONDAY_MORNING);
    await countVisit("/", null);
    await countVisit("/learn", null);
    await countVisit("/learn", null);
    expect(await loadVisitCounts()).toEqual({
      weekStart: "2031-02-10",
      earlierWeek: "2031-02-03",
      laterWeek: null,
      pages: [
        { page: "/learn", days: [2, 0, 0, 0, 0, 0, 0], visits: 2 },
        { page: "/", days: [1, 0, 0, 0, 0, 0, 0], visits: 1 },
      ],
      sites: [],
    });
    expect(await loadVisitCounts("2031-02-05")).toEqual({
      weekStart: "2031-02-03",
      earlierWeek: null,
      laterWeek: "2031-02-10",
      pages: [{ page: "/", days: [0, 0, 0, 0, 0, 0, 1], visits: 1 }],
      sites: [{ site: "news.example.com", visits: 1 }],
    });
  });

  it.each(["2099-01-05", "2031-02-31x", "2031-13-01", "'; DROP", ""])(
    "shows this week when asked for %j",
    async (day) => {
      expect((await loadVisitCounts(day)).weekStart).toBe("2031-02-10");
    },
  );

  it("keeps a limited number of names a week, and the rest as other", async () => {
    for (let i = 0; i < NAMED_SITES_PER_WEEK + 5; i += 1) {
      await countVisit("/", `made-up-${i}.example`);
    }
    await countVisit("/", "made-up-0.example");
    const { sites } = await loadVisitCounts();
    expect(sites).toHaveLength(NAMED_SITES_PER_WEEK + 1);
    expect(sites[0]).toEqual({ site: "made-up-0.example", visits: 2 });
    expect(sites.at(-1)).toEqual({ site: "other", visits: 5 });

    clock("2031-02-17T12:00:00-07:00");
    await countVisit("/", "made-up-104.example");
    expect((await loadVisitCounts()).sites).toEqual([
      { site: "made-up-104.example", visits: 1 },
    ]);
  });

  it("has no column for anything but the name, the day and the total", async () => {
    const columns = await prisma.$queryRaw<{ column_name: string }[]>`
      SELECT column_name FROM information_schema.columns
      WHERE table_schema = current_schema()
        AND table_name IN ('PageVisitCount', 'OutsideSiteCount')`;
    expect(columns.map((column) => column.column_name).sort()).toEqual([
      "day",
      "page",
      "site",
      "visits",
      "visits",
      "weekStart",
    ]);
  });
});
