import type { CommunityPlace } from "../create/communityPlace";
import { prisma } from "./db";
import { plainPlaceName, regionFit } from "./placeNames";

const MAX_MATCHES = 4;
/** `true` puts places in the United States first among names that fit equally. */
const US_FIRST = false;
/**
 * Below this an exact name is no sign of intent, only of a short word. From
 * here on it goes first: by size alone a small Boulder falls behind Boulder City.
 */
const EXACT_NAME_FROM = 4;
const MAX_SAME_NAME = 1000;
const US = "United States";
const LAST_LETTER = "\u{10FFFF}";

type Found = CommunityPlace & { population: number; search: string };

/**
 * The places that start with these letters, exact names first, then the larger.
 * A range and not LIKE, so that the index is used however Postgres plans it.
 */
function namesStartingWith(
  name: string,
  limit: number,
  usFirst: boolean,
): Promise<Found[]> {
  return prisma.$queryRaw<Found[]>`
    SELECT id, label, name, county, state, country, population, search
    FROM "Place"
    WHERE listed AND search >= ${name} AND search < ${name + LAST_LETTER}
    ORDER BY (search = ${name} AND ${name.length >= EXACT_NAME_FROM}) DESC,
      (${usFirst} AND country = ${US}) DESC, population DESC, id
    LIMIT ${limit}`;
}

function namesExactly(names: string[], usFirst: boolean): Promise<Found[]> {
  return prisma.$queryRaw<Found[]>`
    SELECT id, label, name, county, state, country, population, search
    FROM "Place"
    WHERE listed AND search = ANY(${names})
    ORDER BY (${usFirst} AND country = ${US}) DESC, population DESC, id
    LIMIT ${MAX_SAME_NAME}`;
}

type Fitting = { place: Found; fit: "whole" | "part" };

function fitting(places: Found[], regionFor: (_place: Found) => string) {
  return places.flatMap((place): Fitting[] => {
    const fit = regionFit(regionFor(place), place);
    return fit ? [{ place, fit }] : [];
  });
}

/** "Boulder, CO": the name is what comes before the first comma. */
async function withRegion(
  name: string,
  region: string,
  usFirst: boolean,
): Promise<Found[]> {
  const same = fitting(await namesExactly([name], usFirst), () => region);
  const longer =
    name.length >= EXACT_NAME_FROM
      ? fitting(
          await namesStartingWith(name, MAX_SAME_NAME, usFirst),
          () => region,
        )
      : [];
  return [
    ...same.filter(({ fit }) => fit === "whole"),
    ...same.filter(({ fit }) => fit === "part"),
    ...longer,
  ].map(({ place }) => place);
}

/** "Boulder CO": any of the words can be where the name ends. */
async function withoutComma(text: string, usFirst: boolean): Promise<Found[]> {
  const words = text.split(" ");
  const heads = words.slice(1).map((_, i) => words.slice(0, i + 1).join(" "));
  const [started, split] = await Promise.all([
    namesStartingWith(text, MAX_MATCHES, usFirst),
    heads.length > 0 ? namesExactly(heads, usFirst) : [],
  ]);
  const inRegion = fitting(split, (place) =>
    text.slice(place.search.length + 1),
  );
  const rank = (place: Found) =>
    place.search === text && text.length >= EXACT_NAME_FROM
      ? 0
      : inRegion.some((one) => one.place === place && one.fit === "whole")
        ? 1
        : 2;
  const abroad = (place: Found) => (usFirst && place.country !== US ? 1 : 0);
  return [...started, ...inRegion.map(({ place }) => place)].sort(
    (a, b) =>
      rank(a) - rank(b) || abroad(a) - abroad(b) || b.population - a.population,
  );
}

/**
 * Up to four places for what someone typed, or `null` when no list was ever
 * loaded. An error of the database can quote the text, so never log it.
 */
export async function searchPlaces(
  text: string,
  { usFirst = US_FIRST } = {},
): Promise<CommunityPlace[] | null> {
  const comma = text.indexOf(",");
  const name = plainPlaceName(comma < 0 ? text : text.slice(0, comma));
  const region = comma < 0 ? "" : plainPlaceName(text.slice(comma + 1));
  const found =
    name.length < 2
      ? []
      : region
        ? await withRegion(name, region, usFirst)
        : await withoutComma(name, usFirst);
  if (found.length === 0) {
    const any = await prisma.place.findFirst({
      where: { listed: true },
      select: { id: true },
    });
    if (!any) return null;
  }
  return [...new Map(found.map((place) => [place.id, place])).values()]
    .slice(0, MAX_MATCHES)
    .map(({ id, label, name, county, state, country }) => ({
      id,
      label,
      name,
      county,
      state,
      country,
    }));
}
