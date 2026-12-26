/**
 * Matches the places typed into finished Rules before the list existed. Prints
 * counts only, never a typed text.
 *
 * Usage (from repo root):
 *   node --env-file=.env --import tsx scripts/match-places.ts
 *   … scripts/match-places.ts --write   # after a look without it, and a backup
 */
import { parseArgs } from "node:util";
import { PrismaClient } from "@prisma/client";
import { matchTypedPlaces, PlaceListMissing } from "../lib/server/placeMatch";

const { values } = parseArgs({
  options: { write: { type: "boolean", default: false } },
});
const prisma = new PrismaClient({ log: [] });

async function main() {
  const counts = await matchTypedPlaces(prisma, { write: values.write });
  console.log(
    [
      `Finished Rules with a place: ${counts.typed}`,
      `  already matched:   ${counts.alreadyMatched}`,
      `  one place fits:    ${counts.oneFits}`,
      `  several fit:       ${counts.severalFit}`,
      `  none fits:         ${counts.noneFits}`,
      values.write
        ? `Matched now: ${counts.written}`
        : "Nothing was changed. Make a backup before you add --write.",
    ].join("\n"),
  );
}

main()
  .catch((error: unknown) => {
    // A database error can quote what someone typed.
    console.error(
      error instanceof PlaceListMissing
        ? error.message
        : "The places could not be matched. Rules matched so far stay matched. You can run this again.",
    );
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
