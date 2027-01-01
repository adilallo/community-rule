/**
 * Copies the public Rules of the earlier CommunityRule site into this one, to
 * be read at `/archive/<id>`. The export is not in the repository.
 *
 * Usage (from repo root):
 *   node --env-file=.env --import tsx scripts/import-old-rules.ts --from <file>
 *   … scripts/import-old-rules.ts --from <file> --check
 *   … scripts/import-old-rules.ts --from <file> --allow-smaller
 *   … scripts/import-old-rules.ts --remove <id>
 */
import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { PrismaClient } from "@prisma/client";
import { isArchivedRuleId } from "../lib/archivedRule";
import {
  removeArchivedRule,
  saveArchivedRules,
} from "../lib/server/archivedRuleStore";
import { readOldRules } from "../lib/server/oldRules";

const USAGE =
  "Use --from <file>, with --check or --allow-smaller if needed, or --remove <id>.";
const NUMBERS_SHOWN = 5;

async function importFile(
  prisma: PrismaClient,
  path: string,
  options: { check: boolean; allowSmaller: boolean },
) {
  const file = await readFile(path).catch(() => {
    throw new Error("The file cannot be opened.");
  });
  const { rules, leftOut, repeated, maskedEmails, withoutParts } =
    readOldRules(file);
  console.log(`Public Rules in the file: ${rules.length}`);
  console.log(`Left out: ${leftOut}`);
  if (repeated > 0) console.log(`Lines with a repeated number: ${repeated}`);
  console.log(
    `Without text: ${withoutParts.length}${
      withoutParts.length > 0
        ? ` (such as ${withoutParts.slice(0, NUMBERS_SHOWN).join(", ")})`
        : ""
    }`,
  );
  console.log(`Email addresses taken out: ${maskedEmails}`);

  const result = await saveArchivedRules(prisma, rules, options);
  console.log(`Removed earlier: ${result.removedEarlier}`);
  console.log(
    `New: ${result.added}, changed: ${result.changed}, unchanged: ${result.unchanged}, no longer in the file: ${result.gone}`,
  );
  console.log(
    options.check ? "Checked only. Nothing was changed." : "Import finished.",
  );
}

async function remove(prisma: PrismaClient, id: string) {
  if (!isArchivedRuleId(id)) throw new Error("That is not a Rule's number.");
  console.log(
    (await removeArchivedRule(prisma, id))
      ? "Removed. The Rule stays out of every later import."
      : "No Rule with this number could be read. It stays out of every later import.",
  );
}

async function main() {
  const { values } = parseArgs({
    options: {
      from: { type: "string" },
      check: { type: "boolean", default: false },
      "allow-smaller": { type: "boolean", default: false },
      remove: { type: "string" },
    },
  });
  const { from, check, "allow-smaller": allowSmaller, remove: id } = values;
  const isRemoval = id !== undefined;
  if (isRemoval ? from || check || allowSmaller : !from) throw new Error(USAGE);

  const prisma = new PrismaClient({ log: [] });
  try {
    if (isRemoval) await remove(prisma, id);
    else await importFile(prisma, from as string, { check, allowSmaller });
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
