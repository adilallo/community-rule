import { randomUUID } from "node:crypto";
import { PrismaClient, type Prisma } from "@prisma/client";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  TEAM_RULE_DRAFT_TITLE,
  TEAM_RULE_TITLE,
  buildAdoptedTeamRule,
} from "../../lib/create/teamRule";
import { RULE_VISIBILITY } from "../../lib/ruleVisibility";
import { seedTeamRule } from "../../prisma/seed/teamRule";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";

/**
 * Two connections, so a Rule really changes owner between the seed's read and
 * its write. Deletes every Rule with the team Rule's name: use a throwaway
 * database. Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Team Rule seed on Postgres", () => {
  const connect = () =>
    new PrismaClient({ datasourceUrl: databaseUrl || undefined, log: [] });
  const seeder = connect();
  const visitor = connect();
  const member = `member-${randomUUID().slice(0, 8)}`;
  const named = {
    title: { in: [TEAM_RULE_DRAFT_TITLE, TEAM_RULE_TITLE] },
  };

  let hasFixtures = false;

  beforeAll(async () => {
    await onThrowawayDatabase(seeder, databaseUrl, async () => {});
    await onThrowawayDatabase(visitor, databaseUrl, async () => {});
  });

  beforeEach(async () => {
    await onThrowawayDatabase(visitor, databaseUrl, async (tx) => {
      await tx.publishedRule.deleteMany({ where: named });
      await tx.user.upsert({
        where: { id: member },
        create: { id: member, email: `${member}@example.org` },
        update: {},
      });
    });
    hasFixtures = true;
  });

  afterAll(async () => {
    try {
      if (!hasFixtures) return;
      await onThrowawayDatabase(visitor, databaseUrl, async (tx) => {
        await tx.publishedRule.deleteMany({ where: named });
        await tx.user.deleteMany({ where: { id: member } });
      });
    } finally {
      await Promise.all([seeder.$disconnect(), visitor.$disconnect()]);
    }
  });

  const addClaimed = (
    data: Partial<Prisma.PublishedRuleUncheckedCreateInput> = {},
  ) =>
    onThrowawayDatabase(visitor, databaseUrl, (tx) =>
      tx.publishedRule.create({
        data: {
          title: TEAM_RULE_TITLE,
          summary: "Ours",
          document: {},
          seeded: true,
          visibility: RULE_VISIBILITY.public_and_featured,
          claimTokenHash: randomUUID(),
          ...data,
        },
      }),
    );
  const stored = (id: string) =>
    visitor.publishedRule.findUniqueOrThrow({ where: { id } });

  /** The visitor logs in just before the seed's first write. */
  function seedWhileClaimed(id: string) {
    let taken = false;
    return seedTeamRule(
      seeder.$extends({
        query: {
          publishedRule: {
            async updateMany({ args, query }) {
              if (!taken) {
                taken = true;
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

  it("does not write the seeded row when it gets an owner first", async () => {
    const taken = await addClaimed();

    const result = await seedWhileClaimed(taken.id);

    expect(result.action).toBe("created");
    expect(result.id).not.toBe(taken.id);
    expect(await stored(taken.id)).toMatchObject({
      userId: member,
      summary: "Ours",
      document: {},
    });
    expect(await stored(result.id)).toMatchObject({
      userId: null,
      seeded: true,
      document: buildAdoptedTeamRule().document,
    });
    expect(await seedTeamRule(seeder)).toMatchObject({
      action: "unchanged",
      id: result.id,
    });
  });

  it("does not hide or count an extra row when it gets an owner first", async () => {
    const { id } = await seedTeamRule(seeder);
    const extra = await addClaimed({ title: TEAM_RULE_DRAFT_TITLE });

    const result = await seedWhileClaimed(extra.id);

    expect(result).toMatchObject({ action: "unchanged", id });
    expect(await stored(extra.id)).toMatchObject({
      userId: member,
      visibility: RULE_VISIBILITY.public_and_featured,
    });
  });
});
