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
  /** A Rule whose owner deleted it while people still wait for its PDF. */
  const deleting = {
    deletingSince: new Date(),
    userId: null,
    claimTokenHash: null,
    visibility: RULE_VISIBILITY.private,
  };
  const stored = (id: string) =>
    visitor.publishedRule.findUniqueOrThrow({ where: { id } });
  const featured = () =>
    visitor.publishedRule.findMany({
      where: { ...named, visibility: RULE_VISIBILITY.public_and_featured },
    });

  /** The visitor logs in just before the seed's write with this number. */
  const seedWhileClaimed = (id: string, writeNumber: number) =>
    seedWhile(writeNumber, (tx) =>
      tx.publishedRule.update({
        where: { id },
        data: { userId: member, claimTokenHash: null },
      }),
    );

  function seedWhile(
    writeNumber: number,
    change: (_tx: Prisma.TransactionClient) => Promise<unknown>,
  ) {
    let writes = 0;
    return seedPilotRules(
      seeder.$extends({
        query: {
          publishedRule: {
            async updateMany({ args, query }) {
              writes += 1;
              if (writes === writeNumber)
                await onThrowawayDatabase(visitor, databaseUrl, change);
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

  it.each([
    [oldMedics, true],
    [oldMedics, false],
    [medics, true],
    [medics, false],
  ])(
    "leaves a Rule named %s alone while it is being deleted (seeded: %s)",
    async (title, seeded) => {
      await start();
      const rule = await add({ title, seeded, ...deleting });

      const result = await seedPilotRules(seeder);

      expect(result.ids[2]).not.toBe(rule.id);
      expect(await stored(rule.id)).toEqual(rule);
      expect((await seedPilotRules(seeder)).action).toBe("unchanged");
      expect(await stored(rule.id)).toEqual(rule);
    },
  );

  it.each([1, 2])(
    "leaves a Rule alone when its deletion starts just before write %i",
    async (writeNumber) => {
      await start();
      const first = await add(pilot);
      const extra = await add(pilot);
      const id = writeNumber === 1 ? first.id : extra.id;
      let left: unknown;

      const result = await seedWhile(writeNumber, async (tx) => {
        left = await tx.publishedRule.update({
          where: { id },
          data: deleting,
        });
      });

      expect(result.ids[2]).not.toBe(id);
      expect(left).toBeDefined();
      expect(await stored(id)).toEqual(left);
    },
  );
});
