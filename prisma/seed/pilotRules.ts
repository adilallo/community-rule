import { isDeepStrictEqual } from "node:util";
import type { Prisma, PrismaClient } from "@prisma/client";
import completedRules from "../../messages/en/pages/useCasesCompletedRules.json";
import { RULE_VISIBILITY } from "../../lib/ruleVisibility";

export const PILOT_RULE_TITLES = [
  "Mutual Aid Colorado",
  "Boulder Food Not Bombs",
  "Boulder County Street Medics",
] as const;

/**
 * Rows the seed may write. Someone can claim a Rule between the seed's read and
 * its write, so every write repeats this as well as the read.
 */
const SEED_MAY_WRITE = {
  userId: null,
  deletingSince: null,
  OR: [{ seeded: true }, { claimTokenHash: null }],
} satisfies Prisma.PublishedRuleWhereInput;

const MAX_WRITE_TRIES = 3;

export type SeedPilotRulesResult = {
  action: "created" | "updated" | "unchanged";
  titles: string[];
  ids: string[];
};

type PilotSeed = {
  title: string;
  aliases: string[];
  summary: string;
  document: Prisma.InputJsonValue;
  communityLocation: string;
  orgType: string;
};

const PILOTS: PilotSeed[] = [
  {
    title: PILOT_RULE_TITLES[0],
    aliases: [PILOT_RULE_TITLES[0]],
    summary: completedRules.mutualAidColorado.summary,
    document: completedRules.mutualAidColorado.document as Prisma.InputJsonValue,
    communityLocation: "Colorado",
    orgType: "mutualAid",
  },
  {
    title: PILOT_RULE_TITLES[1],
    aliases: [PILOT_RULE_TITLES[1], "Food Not Bombs Boulder"],
    summary: completedRules.foodNotBombs.summary,
    document: completedRules.foodNotBombs.document as Prisma.InputJsonValue,
    communityLocation: "Boulder",
    orgType: "mutualAid",
  },
  {
    title: PILOT_RULE_TITLES[2],
    aliases: [PILOT_RULE_TITLES[2], "Boulder Street Medics"],
    summary: completedRules.boulderCountyStreetMedics.summary,
    document: completedRules.boulderCountyStreetMedics
      .document as Prisma.InputJsonValue,
    communityLocation: "Boulder",
    orgType: "mutualAid",
  },
];

function dataFor(pilot: PilotSeed) {
  return {
    title: pilot.title,
    summary: pilot.summary,
    document: pilot.document,
    visibility: RULE_VISIBILITY.public_and_featured,
    communityLocation: pilot.communityLocation,
    orgType: pilot.orgType,
    seeded: true,
    claimTokenHash: null,
  };
}

type PilotResult = { action: SeedPilotRulesResult["action"]; id: string };

/** Null when the chosen row stopped being the seed's to write. */
async function tryUpsertPilot(
  prisma: PrismaClient,
  pilot: PilotSeed,
): Promise<PilotResult | null> {
  const data = dataFor(pilot);
  const rows = await prisma.publishedRule.findMany({
    where: {
      title: { in: pilot.aliases },
      ...SEED_MAY_WRITE,
    },
    orderBy: [{ seeded: "desc" }, { createdAt: "asc" }],
    select: {
      id: true,
      title: true,
      summary: true,
      document: true,
      visibility: true,
      communityLocation: true,
      orgType: true,
      seeded: true,
      claimTokenHash: true,
    },
  });

  const canonical = rows[0];
  if (!canonical) {
    const row = await prisma.publishedRule.create({
      data: {
        userId: null,
        ...data,
      },
      select: { id: true },
    });
    return { action: "created", id: row.id };
  }

  const matches =
    canonical.title === data.title &&
    canonical.summary === data.summary &&
    canonical.visibility === data.visibility &&
    canonical.communityLocation === data.communityLocation &&
    canonical.orgType === data.orgType &&
    canonical.seeded === true &&
    canonical.claimTokenHash === null &&
    isDeepStrictEqual(canonical.document, data.document);

  let action: SeedPilotRulesResult["action"] = "unchanged";
  if (!matches) {
    const { count } = await prisma.publishedRule.updateMany({
      where: { id: canonical.id, ...SEED_MAY_WRITE },
      data,
    });
    if (count === 0) return null;
    action = "updated";
  }

  const extraIds = rows
    .filter(
      (row) =>
        row.id !== canonical.id &&
        row.visibility === RULE_VISIBILITY.public_and_featured,
    )
    .map((row) => row.id);
  if (extraIds.length > 0) {
    const { count } = await prisma.publishedRule.updateMany({
      where: { id: { in: extraIds }, ...SEED_MAY_WRITE },
      data: { visibility: RULE_VISIBILITY.private },
    });
    if (count > 0) action = "updated";
  }

  return { action, id: canonical.id };
}

async function upsertPilot(
  prisma: PrismaClient,
  pilot: PilotSeed,
): Promise<PilotResult> {
  for (let attempt = 0; attempt < MAX_WRITE_TRIES; attempt += 1) {
    const result = await tryUpsertPilot(prisma, pilot);
    if (result) return result;
  }
  throw new Error(
    `Pilot Rule "${pilot.title}" was not written: its row changed hands ${MAX_WRITE_TRIES} times while the seed ran. Run the seed again.`,
  );
}

/**
 * Upserts the three consenting pilot Rules as public and featured.
 * Other titles are left alone. Only catalog rows (userId null) are
 * matched — a member-owned Rule with a pilot name is never overwritten, nor is
 * one a guest's browser can still claim. A claim left on a seeded row is
 * cleared, or the browser that made it could edit, delete or keep the pilot.
 * Extra catalog copies of a pilot title are taken out of the catalog so
 * two featured rows cannot share a name.
 */
export async function seedPilotRules(
  prisma: PrismaClient,
): Promise<SeedPilotRulesResult> {
  const results = [];
  for (const pilot of PILOTS) {
    results.push(await upsertPilot(prisma, pilot));
  }

  const created = results.some((row) => row.action === "created");
  const updated = results.some((row) => row.action === "updated");
  const action: SeedPilotRulesResult["action"] = created
    ? "created"
    : updated
      ? "updated"
      : "unchanged";

  return {
    action,
    titles: [...PILOT_RULE_TITLES],
    ids: results.map((row) => row.id),
  };
}
