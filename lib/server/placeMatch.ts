import type { PrismaClient } from "@prisma/client";
import type { CommunityPlace } from "../create/communityPlace";
import { plainPlaceName, regionFit } from "./placeNames";

export type PlaceMatchCounts = {
  /** Finished Rules with anything written as their place. */
  typed: number;
  alreadyMatched: number;
  oneFits: number;
  severalFit: number;
  noneFits: number;
  written: number;
};

type Fit = CommunityPlace | "several" | "none";
type Listed = CommunityPlace & { search: string };

/** Every way to read the text as a name and the region after it. */
function readings(text: string): Map<string, string> {
  const comma = text.indexOf(",");
  if (comma >= 0) {
    const name = plainPlaceName(text.slice(0, comma));
    return new Map([[name, plainPlaceName(text.slice(comma + 1))]]);
  }
  const words = plainPlaceName(text).split(" ");
  return new Map(
    words.map((_, i) => [
      words.slice(0, i + 1).join(" "),
      words.slice(i + 1).join(" "),
    ]),
  );
}

/**
 * The one place these words can mean. Stricter than the search, which only
 * offers: here nobody looks at the answer.
 */
async function onlyFit(prisma: PrismaClient, text: string): Promise<Fit> {
  const regionAfter = readings(text);
  const names = [...regionAfter.keys()].filter((name) => name.length > 1);
  const named: Listed[] = await prisma.place.findMany({
    where: { listed: true, search: { in: names } },
    select: {
      id: true,
      label: true,
      name: true,
      county: true,
      state: true,
      country: true,
      search: true,
    },
  });
  const fitting = named.filter((place) => {
    const region = regionAfter.get(place.search);
    return !region || regionFit(region, place) === "whole";
  });
  if (fitting.length !== 1) return fitting.length === 0 ? "none" : "several";
  if (!regionAfter.get(fitting[0].search)) {
    // "New York" can be the city and "USA" is hardly Usa in Japan.
    const beginning = await prisma.place.count({
      where: { listed: true, search: { startsWith: fitting[0].search } },
    });
    if (beginning > 1) return "several";
  }
  const { search: _search, ...place } = fitting[0];
  return place;
}

/**
 * Gives finished Rules from before the list the place their words name, when
 * exactly one fits. Without `write` it only counts.
 */
export async function matchTypedPlaces(
  prisma: PrismaClient,
  { write = false } = {},
): Promise<PlaceMatchCounts> {
  const anyPlace = await prisma.place.findFirst({
    where: { listed: true },
    select: { id: true },
  });
  if (!anyPlace) throw new PlaceListMissing();

  const rules = await prisma.$queryRaw<
    Array<{ id: string; text: string; matched: boolean }>
  >`
    SELECT id, "communityLocation" AS text, "communityPlace" IS NOT NULL AS matched
    FROM "PublishedRule"
    WHERE btrim("communityLocation") <> '' AND "deletingSince" IS NULL`;
  const counts: PlaceMatchCounts = {
    typed: rules.length,
    alreadyMatched: 0,
    oneFits: 0,
    severalFit: 0,
    noneFits: 0,
    written: 0,
  };
  const fits = new Map<string, Fit>();
  for (const { id, text, matched } of rules) {
    if (matched) {
      counts.alreadyMatched += 1;
      continue;
    }
    const fit = fits.get(text) ?? (await onlyFit(prisma, text));
    fits.set(text, fit);
    if (fit === "none") counts.noneFits += 1;
    else if (fit === "several") counts.severalFit += 1;
    else {
      counts.oneFits += 1;
      if (!write) continue;
      // The number counts only while its label equals the Rule's text, so the
      // typed words are the label. Raw, because Prisma would move `updatedAt`.
      const place = JSON.stringify({ ...fit, label: text });
      counts.written += await prisma.$executeRaw`
        UPDATE "PublishedRule" SET "communityPlace" = ${place}::jsonb
        WHERE id = ${id} AND "communityPlace" IS NULL
          AND "communityLocation" = ${text} AND "deletingSince" IS NULL`;
    }
  }
  return counts;
}

export class PlaceListMissing extends Error {
  constructor() {
    super("The list of places is not loaded.");
  }
}
