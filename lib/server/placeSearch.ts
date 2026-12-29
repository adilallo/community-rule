import type { CommunityPlace } from "../create/communityPlace";
import { prisma } from "./db";
import { plainPlaceName, regionFit } from "./placeNames";

const MAX_MATCHES = 4;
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
 * The places that start with these letters: exact names first, then those in
 * the United States, then the larger.
 * A range and not LIKE, so that the index is used however Postgres plans it.
 */
function namesStartingWith(name: string, limit: number): Promise<Found[]> {
  return prisma.$queryRaw<Found[]>`
    SELECT id, label, name, county, state, country, population, search
    FROM "Place"
    WHERE listed AND search >= ${name} AND search < ${name + LAST_LETTER}
    ORDER BY (search = ${name} AND ${name.length >= EXACT_NAME_FROM}) DESC,
      (country = ${US}) DESC, population DESC, id
    LIMIT ${limit}`;
}

/**
 * The place with the most people, if it is outside the United States. Exact
 * names count before longer ones: by size alone Cambridge is Cambridgeshire.
 * The number of a state or county is the sum of its towns, so Paris would be
 * the department and never the city: the town with the area's name stands for
 * it. Towns have the shorter label.
 */
function largestAbroad(name: string): Promise<Found[]> {
  return prisma.$queryRaw<Found[]>`
    WITH largest AS (
      SELECT id, name, county, state, country, search
      FROM "Place"
      WHERE listed AND search >= ${name} AND search < ${name + LAST_LETTER}
      ORDER BY (search = ${name} AND ${name.length >= EXACT_NAME_FROM}) DESC,
        population DESC, (search = ${name}) DESC, id
      LIMIT 1
    )
    SELECT place.id, place.label, place.name, place.county, place.state,
      place.country, place.population, place.search
    FROM largest
    JOIN "Place" place ON place.listed
      AND place.search = largest.search
      AND place.country = largest.country
      AND place.state IS NOT DISTINCT FROM largest.state
      AND (place.id = largest.id
        OR (largest.county IS NULL AND largest.name = largest.state)
        OR (largest.name = largest.county AND place.county = largest.county))
    WHERE largest.country <> ${US}
    ORDER BY length(place.label), place.population DESC, place.id
    LIMIT 1`;
}

function namesExactly(names: string[]): Promise<Found[]> {
  return prisma.$queryRaw<Found[]>`
    SELECT id, label, name, county, state, country, population, search
    FROM "Place"
    WHERE listed AND search = ANY(${names})
    ORDER BY (country = ${US}) DESC, population DESC, id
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
async function withRegion(name: string, region: string): Promise<Found[]> {
  const same = fitting(await namesExactly([name]), () => region);
  const longer =
    name.length >= EXACT_NAME_FROM
      ? fitting(await namesStartingWith(name, MAX_SAME_NAME), () => region)
      : [];
  return [
    ...same.filter(({ fit }) => fit === "whole"),
    ...same.filter(({ fit }) => fit === "part"),
    ...longer,
  ].map(({ place }) => place);
}

/** "Boulder CO": any of the words can be where the name ends. */
async function withoutComma(text: string): Promise<Found[]> {
  const words = text.split(" ");
  const heads = words.slice(1).map((_, i) => words.slice(0, i + 1).join(" "));
  const [started, [largest], split] = await Promise.all([
    namesStartingWith(text, MAX_MATCHES),
    largestAbroad(text),
    heads.length > 0 ? namesExactly(heads) : [],
  ]);
  const inRegion = fitting(split, (place) =>
    text.slice(place.search.length + 1),
  );
  if (
    largest &&
    inRegion.length === 0 &&
    started.length === MAX_MATCHES &&
    !started.some((place) => place.id === largest.id)
  ) {
    return [...started.slice(0, -1), largest];
  }
  const rank = (place: Found) =>
    place.search === text && text.length >= EXACT_NAME_FROM
      ? 0
      : inRegion.some((one) => one.place === place && one.fit === "whole")
        ? 1
        : 2;
  const abroad = (place: Found) => (place.country === US ? 0 : 1);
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
): Promise<CommunityPlace[] | null> {
  const comma = text.indexOf(",");
  const name = plainPlaceName(comma < 0 ? text : text.slice(0, comma));
  const region = comma < 0 ? "" : plainPlaceName(text.slice(comma + 1));
  const found =
    name.length < 2
      ? []
      : region
        ? await withRegion(name, region)
        : await withoutComma(name);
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
