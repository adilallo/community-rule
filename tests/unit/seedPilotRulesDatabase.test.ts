import { randomUUID } from "node:crypto";
import { PrismaClient, type Prisma } from "@prisma/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RULE_VISIBILITY } from "../../lib/ruleVisibility";
import {
  PILOT_RULE_TITLES,
  seedPilotRules,
} from "../../prisma/seed/pilotRules";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
const medics = PILOT_RULE_TITLES[2];
const oldMedics = "Boulder Street Medics";

/**
 * Two connections, so a Rule really changes owner between the seed's read and
 * its write. Rewrites every Rule with a pilot name: use a throwaway database.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Pilot Rule seed on Postgres", () => {
  const connect = () =>
    new PrismaClient({ datasourceUrl: databaseUrl || undefined, log: [] });
  const seeder = connect();
  const visitor = connect();
  const member = `member-${randomUUID().slice(0, 8)}`;
  const named = { title: { in: [medics, oldMedics] } };

  let hasFixtures = false;

  beforeAll(async () => {
    await onThrowawayDatabase(seeder, databaseUrl, async () => {});
    await onThrowawayDatabase(visitor, databaseUrl, async () => {});
  });

  afterAll(async () => {
    try {
      if (!hasFixtures) return;
      await onThrowawayDatabase(visitor, databaseUrl, async (tx) => {
        await tx.user.deleteMany({ where: { id: member } });
        await tx.publishedRule.deleteMany({ where: named });
      });
    } finally {
      await Promise.all([seeder.$disconnect(), visitor.$disconnect()]);
    }
  });

  async function start() {
    await onThrowawayDatabase(visitor, databaseUrl, async (tx) => {
      await tx.publishedRule.deleteMany({ where: named });
      await tx.user.upsert({
        where: { id: member },
        create: { id: member, email: `${member}@example.org` },
        update: {},
      });
    });
    hasFixtures = true;
    await seedPilotRules(seeder);
    await onThrowawayDatabase(visitor, databaseUrl, (tx) =>
      tx.publishedRule.deleteMany({ where: named }),
    );
  }

  const add = (data: Partial<Prisma.PublishedRuleUncheckedCreateInput>) =>
    onThrowawayDatabase(visitor, databaseUrl, (tx) =>
      tx.publishedRule.create({
        data: { title: oldMedics, summary: "Ours", document: {}, ...data },
      }),
    );
  const pilot = {
    seeded: true,
    visibility: RULE_VISIBILITY.public_and_featured,
  };
  const stored = (id: string) =>
    visitor.publishedRule.findUniqueOrThrow({ where: { id } });
  const featured = () =>
    visitor.publishedRule.findMany({
      where: { ...named, visibility: RULE_VISIBILITY.public_and_featured },
    });

  /** The visitor logs in just before the seed's write with this number. */
  function seedWhileClaimed(id: string, writeNumber: number) {
    let writes = 0;
    return seedPilotRules(
      seeder.$extends({
        query: {
          publishedRule: {
            async updateMany({ args, query }) {
              writes += 1;
              if (writes === writeNumber) {
                await onThrowawayDatabase(visitor, databaseUrl, (tx) =>
                  tx.publishedRule.update({
                    where: { id },
                    data: { userId: member, claimTokenHash: null },
                  }),
                );
              }
              return query(args);
            },
          },
        },
      }) as unknown as PrismaClient,
    );
  }

  it.each([oldMedics, medics])(
    "renames the seeded row and leaves a guest's own %s alone",
    async (title) => {
      await start();
      const guest = await add({ title, claimTokenHash: randomUUID() });
      const { id } = await add({ ...pilot, claimTokenHash: randomUUID() });

      const first = await seedPilotRules(seeder);

      expect(first.action).toBe("updated");
      expect(first.ids[2]).toBe(id);
      expect((await featured()).map((rule) => [rule.id, rule.title])).toEqual([
        [id, medics],
      ]);
      expect((await stored(id)).claimTokenHash).toBeNull();
      expect(await stored(guest.id)).toEqual(guest);
      expect((await seedPilotRules(seeder)).action).toBe("unchanged");
      expect(await stored(guest.id)).toEqual(guest);
    },
  );

  it("does not write a row that gets an owner before the main write", async () => {
    await start();
    const taken = await add({ ...pilot, claimTokenHash: randomUUID() });

    const result = await seedWhileClaimed(taken.id, 1);

    expect(result.ids[2]).not.toBe(taken.id);
    expect(await stored(taken.id)).toMatchObject({
      userId: member,
      title: oldMedics,
      summary: "Ours",
    });
  });

  it("does not hide an extra row that gets an owner before the second write", async () => {
    await start();
    const { id } = await add(pilot);
    const extra = await add({ ...pilot, claimTokenHash: randomUUID() });

    const result = await seedWhileClaimed(extra.id, 2);

    expect(result.ids[2]).toBe(id);
    expect(await stored(extra.id)).toMatchObject({
      userId: member,
      visibility: RULE_VISIBILITY.public_and_featured,
    });
  });
});
