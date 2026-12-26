/**
 * Loads the list of places a community can pick from, or replaces it with a
 * newer one. The data is not in the repository.
 *
 * Usage (from repo root):
 *   node --env-file=.env --import tsx scripts/load-places.ts
 *   … scripts/load-places.ts --from <folder with the four downloaded files>
 *   … scripts/load-places.ts --allow-smaller
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { PrismaClient } from "@prisma/client";
import { PLACE_LIST_FILES, readPlaceList } from "../lib/server/placeList";
import { savePlaceList } from "../lib/server/placeListStore";
import { unzipOne } from "../lib/server/unzipOne";

const SOURCE = "https://download.geonames.org/export/dump";
const ZIP_NAME = "cities500.zip";
const DOWNLOAD_TIMEOUT_MS = 5 * 60 * 1000;

async function fileFrom(folder: string | undefined, name: string) {
  if (folder) return readFile(path.join(folder, name));
  const url = `${SOURCE}/${name}`;
  let response: Response;
  try {
    response = await fetch(url, {
      signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
    });
  } catch {
    throw new Error(`Could not reach ${url}.`);
  }
  if (!response.ok) {
    throw new Error(`${url} answered ${response.status}.`);
  }
  return Buffer.from(await response.arrayBuffer());
}

async function* whole(bytes: Uint8Array) {
  yield bytes;
}

async function main() {
  const { values } = parseArgs({
    options: {
      from: { type: "string" },
      "allow-smaller": { type: "boolean", default: false },
    },
  });
  const [zip, counties, states, countries] = await Promise.all(
    [
      ZIP_NAME,
      PLACE_LIST_FILES.counties,
      PLACE_LIST_FILES.states,
      PLACE_LIST_FILES.countries,
    ].map((name) => fileFrom(values.from, name)),
  );
  const rows = await readPlaceList({
    places: unzipOne(zip, PLACE_LIST_FILES.places),
    counties: whole(counties),
    states: whole(states),
    countries: whole(countries),
  });

  const prisma = new PrismaClient();
  try {
    const { written, removed } = await savePlaceList(prisma, rows, {
      allowSmaller: values["allow-smaller"],
    });
    console.log(
      `Place list loaded: ${rows.length} places, ${written} new or changed, ${removed} no longer offered.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(
    `${error instanceof Error ? error.message : String(error)}\nNothing was changed.`,
  );
  process.exitCode = 1;
});
