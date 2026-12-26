import { Prisma } from "@prisma/client";
import { publicPagePaths } from "../publicPages";
import { showsARule } from "../visitRules";
import { prisma } from "./db";
import { quietCount } from "./quietCount";

const SCOPE = "visits";
const DAY_MS = 24 * 60 * 60 * 1000;

const KINDS: ReadonlySet<string> = new Set([
  "create",
  "email-change",
  "login",
  "profile",
]);
const OTHER_PAGES = "/other/";

/** Has no dot, so it can never be a website's name. */
export const OTHER_SITES = "other";
/** Anyone can send invented names. They must not fill the table. */
export const NAMED_SITES_PER_WEEK = 100;

const HOST_NAME =
  /^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/;
const OUR_NAMES = /(?:^|\.)communityrule\.(?:info|com)$/;

let publicPages: ReadonlySet<string> | undefined;

/**
 * The name a page is counted under, or null when it is not counted. Nothing
 * the browser sent is returned unless it is in {@link publicPagePaths}.
 */
export function countedPage(pathname: string): string | null {
  if (showsARule(pathname)) return null;
  publicPages ??= new Set(publicPagePaths());
  const path = pathname.replace(/\/+$/, "") || "/";
  if (publicPages.has(path)) return path;
  const kind = path.split("/")[1];
  return KINDS.has(kind) ? `/${kind}/` : OTHER_PAGES;
}

/** A website's name without `www.`, or null when it is ours or not a name. */
export function countedSite(
  name: string | undefined,
  ownHost: string,
): string | null {
  const site = name?.toLowerCase().replace(/^www\./, "") ?? "";
  if (!HOST_NAME.test(site) || OUR_NAMES.test(site)) return null;
  return site === ownHost.toLowerCase().replace(/^www\./, "") ? null : site;
}

/** A day in Denver as `YYYY-MM-DD`, which is how Swedish writes it. */
function denverDay(at: Date): string {
  return at.toLocaleDateString("sv-SE", { timeZone: "America/Denver" });
}

function daysAfter(day: string, days: number): string {
  return new Date(Date.parse(day) + days * DAY_MS).toISOString().slice(0, 10);
}

function mondayOf(day: string): string {
  return daysAfter(day, -((new Date(day).getUTCDay() + 6) % 7));
}

/**
 * Adds 1 to a site's total, or to {@link OTHER_SITES} once the week is full.
 * Adds nothing for a new name in a week with room, unless `admitNew`.
 */
function addSite(week: string, site: string, admitNew: boolean): Prisma.Sql {
  return Prisma.sql`
    WITH named AS (
      SELECT "site" FROM "OutsideSiteCount"
      WHERE "weekStart" = ${week}::date AND "site" <> ${OTHER_SITES}
    ), counted AS (
      SELECT CASE
        WHEN ${site} = ${OTHER_SITES} OR ${site} IN (SELECT "site" FROM named)
          THEN ${site}
        WHEN (SELECT count(*) FROM named) >= ${NAMED_SITES_PER_WEEK}
          THEN ${OTHER_SITES}
        WHEN ${admitNew} THEN ${site}
      END AS "site"
    )
    INSERT INTO "OutsideSiteCount" ("weekStart", "site", "visits")
    SELECT ${week}::date, "site", 1 FROM counted WHERE "site" IS NOT NULL
    ON CONFLICT ("weekStart", "site")
    DO UPDATE SET "visits" = "OutsideSiteCount"."visits" + 1`;
}

async function countSite(week: string, site: string): Promise<void> {
  if (await prisma.$executeRaw(addSite(week, site, false))) return;
  // New names take turns, or several could take the week's last place. The lock
  // must be a statement of its own: one that waits for it halfway still sees
  // the table as it was before the wait.
  await prisma.$transaction([
    prisma.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${week}, 2))`,
    prisma.$executeRaw(addSite(week, site, true)),
  ]);
}

export async function countVisit(
  page: string,
  site: string | null,
): Promise<void> {
  const day = denverDay(new Date());
  await Promise.all([
    // In one statement, so that visits at the same moment all count.
    quietCount(SCOPE, "pages", () =>
      prisma.$executeRaw(Prisma.sql`
        INSERT INTO "PageVisitCount" ("day", "page", "visits")
        VALUES (${day}::date, ${page}, 1)
        ON CONFLICT ("day", "page")
        DO UPDATE SET "visits" = "PageVisitCount"."visits" + 1`),
    ),
    site && quietCount(SCOPE, "sites", () => countSite(mondayOf(day), site)),
  ]);
}

export type VisitCounts = {
  /** The Monday, as `YYYY-MM-DD`. */
  weekStart: string;
  /** Null when no visit was counted before this week. */
  earlierWeek: string | null;
  /** Null in the current week. */
  laterWeek: string | null;
  /** Most visits first. `days` runs from Monday to Sunday. */
  pages: { page: string; days: number[]; visits: number }[];
  /** Most visits first, {@link OTHER_SITES} last. */
  sites: { site: string; visits: number }[];
};

/** The week that has `day` in it, or this week when that is no past day. */
function weekFor(day: string | undefined): string {
  const thisWeek = mondayOf(denverDay(new Date()));
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return thisWeek;
  if (Number.isNaN(Date.parse(day))) return thisWeek;
  const asked = mondayOf(day);
  return asked < thisWeek ? asked : thisWeek;
}

export async function loadVisitCounts(day?: string): Promise<VisitCounts> {
  const weekStart = weekFor(day);
  const monday = new Date(weekStart);
  const [pageRows, siteRows, before] = await Promise.all([
    prisma.pageVisitCount.findMany({
      where: { day: { gte: monday, lt: new Date(daysAfter(weekStart, 7)) } },
    }),
    prisma.outsideSiteCount.findMany({ where: { weekStart: monday } }),
    prisma.pageVisitCount.findFirst({
      where: { day: { lt: monday } },
      select: { day: true },
    }),
  ]);

  const byPage = new Map<string, number[]>();
  for (const row of pageRows) {
    const days = byPage.get(row.page) ?? Array<number>(7).fill(0);
    days[(row.day.getTime() - monday.getTime()) / DAY_MS] = row.visits;
    byPage.set(row.page, days);
  }

  return {
    weekStart,
    earlierWeek: before ? daysAfter(weekStart, -7) : null,
    laterWeek: weekStart < weekFor(undefined) ? daysAfter(weekStart, 7) : null,
    pages: [...byPage]
      .map(([page, days]) => ({
        page,
        days,
        visits: days.reduce((sum, visits) => sum + visits, 0),
      }))
      .sort((a, b) => b.visits - a.visits || a.page.localeCompare(b.page)),
    sites: siteRows
      .map(({ site, visits }) => ({ site, visits }))
      .sort(
        (a, b) =>
          Number(a.site === OTHER_SITES) - Number(b.site === OTHER_SITES) ||
          b.visits - a.visits ||
          a.site.localeCompare(b.site),
      ),
  };
}
