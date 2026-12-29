import { randomUUID } from "node:crypto";
import { PrismaClient, type Prisma } from "@prisma/client";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  TEAM_RULE_DRAFT_TITLE,
  TEAM_RULE_TITLE,
  buildAdoptedTeamRule,
} from "../../lib/create/teamRule";
import { RULE_VISIBILITY } from "../../lib/ruleVisibility";
import { markRuleDeleting } from "../../lib/server/ruleDeletion";
import { seedTeamRule } from "../../prisma/seed/teamRule";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";

/**
 * Two connections, so someone really claims or deletes a Rule between the
 * seed's read and its write. Deletes every Rule with the team Rule's name: use
 * a throwaway database. Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Team Rule seed on Postgres", () => {
  const connect = () =>
    new PrismaClient({ datasourceUrl: databaseUrl || undefined, log: [] });
  const seeder = connect();
  const visitor = connect();
  const member = `member-${randomUUID().slice(0, 8)}`;
  const named = { title: { in: [TEAM_RULE_DRAFT_TITLE, TEAM_RULE_TITLE] } };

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
        await tx.deletedRuleCopy.deleteMany({ where: named });
        await tx.user.deleteMany({ where: { id: member } });
      });
    } finally {
      await Promise.all([seeder.$disconnect(), visitor.$disconnect()]);
    }
  });

  /** `after` keeps the order the seed reads them in. */
  const addClaimed = (
    after = 0,
    data: Partial<Prisma.PublishedRuleUncheckedCreateInput> = {},
  ) =>
    onThrowawayDatabase(visitor, databaseUrl, (tx) =>
      tx.publishedRule.create({
        data: {
          title: TEAM_RULE_TITLE,
          summary: "Ours",
          document: { ours: true },
          seeded: true,
          visibility: RULE_VISIBILITY.public_and_featured,
          claimTokenHash: randomUUID(),
          createdAt: new Date(Date.UTC(2026, 0, 1 + after)),
          ...data,
        },
      }),
    );
  const stored = (id: string) =>
    visitor.publishedRule.findUniqueOrThrow({ where: { id } });
  const featured = async () =>
    (
      await visitor.publishedRule.findMany({
        where: { ...named, visibility: RULE_VISIBILITY.public_and_featured },
      })
    ).map((rule) => rule.id);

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

  /** The visitor logs in, which claims the Rule, and deletes it. */
  async function startDeleting(id: string) {
    const { title, updatedAt } = await onThrowawayDatabase(
      visitor,
      databaseUrl,
      (tx) =>
        tx.publishedRule.update({
          where: { id },
          data: { userId: member, claimTokenHash: null },
        }),
    );
    const copy = { ruleId: id, updatedAt, title, filename: "rule.pdf" };
    await onThrowawayDatabase(visitor, databaseUrl, (tx) =>
      markRuleDeleting(tx, { ...copy, pdf: new Uint8Array([1]) }, []),
    );
    const left = await stored(id);
    expect(left).toMatchObject({
      visibility: RULE_VISIBILITY.private,
      document: { ours: true },
      userId: null,
      deletingSince: expect.any(Date),
      updatedAt,
    });
    return left;
  }

  /** Deletes a Rule just before each of the seed's writes, in order. */
  function seedWhileDeleting(...ids: (string | null)[]) {
    const left: Awaited<ReturnType<typeof stored>>[] = [];
    const result = seedTeamRule(
      seeder.$extends({
        query: {
          publishedRule: {
            async updateMany({ args, query }) {
              const id = ids.shift();
              if (id) left.push(await startDeleting(id));
              return query(args);
            },
          },
        },
      }) as unknown as PrismaClient,
    );
    return { result, left };
  }

  it("does not write the seeded row when it gets an owner first", async () => {
    const taken = await addClaimed();

    const result = await seedWhileClaimed(taken.id);

    expect(result.action).toBe("created");
    expect(result.id).not.toBe(taken.id);
    expect(await stored(taken.id)).toMatchObject({
      userId: member,
      summary: "Ours",
      document: { ours: true },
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
    const extra = await addClaimed(0, {
      title: TEAM_RULE_DRAFT_TITLE,
      createdAt: new Date(),
    });

    const result = await seedWhileClaimed(extra.id);

    expect(result).toMatchObject({ action: "unchanged", id });
    expect(await stored(extra.id)).toMatchObject({
      userId: member,
      visibility: RULE_VISIBILITY.public_and_featured,
    });
  });

  it("does not write a Rule when its deletion starts first", async () => {
    const chosen = await addClaimed();
    const next = await addClaimed(1);

    const { result, left } = seedWhileDeleting(chosen.id);

    expect(await result).toMatchObject({ action: "updated", id: next.id });
    expect(left).toHaveLength(1);
    expect(await stored(chosen.id)).toEqual(left[0]);
    expect(await featured()).toEqual([next.id]);
    expect(await seedTeamRule(seeder)).toMatchObject({
      action: "unchanged",
      id: next.id,
    });
    expect(await stored(chosen.id)).toEqual(left[0]);
  });

  it("makes its own Rule when the only one is deleted first", async () => {
    const { id } = await addClaimed(0, { title: TEAM_RULE_DRAFT_TITLE });

    const { result, left } = seedWhileDeleting(id);
    const made = await result;

    expect(made.action).toBe("created");
    expect(made.id).not.toBe(id);
    expect(left).toHaveLength(1);
    expect(await stored(id)).toEqual(left[0]);
    expect(await featured()).toEqual([made.id]);
  });

  it("does not hide or count an extra Rule when its deletion starts first", async () => {
    const extra = await addClaimed(1);
    const team = await addClaimed();
    // The first write is the main one: both rows are stale.
    const { result, left } = seedWhileDeleting(null, extra.id);

    expect(await result).toMatchObject({ action: "updated", id: team.id });
    expect(left).toHaveLength(1);
    expect(await stored(extra.id)).toEqual(left[0]);
    expect(await featured()).toEqual([team.id]);

    const late = await addClaimed(2);
    const again = seedWhileDeleting(late.id);

    expect(await again.result).toMatchObject({
      action: "unchanged",
      id: team.id,
    });
    expect(await stored(late.id)).toEqual(again.left[0]);
  });

  it("stops after three lost Rules, and the next run writes the fourth", async () => {
    const ids: string[] = [];
    for (let after = 0; after < 4; after += 1) {
      ids.push((await addClaimed(after)).id);
    }

    const { result, left } = seedWhileDeleting(...ids.slice(0, 3));

    await expect(result).rejects.toThrow("changed hands 3 times");
    expect(await Promise.all(ids.slice(0, 3).map(stored))).toEqual(left);
    expect(await stored(ids[3]!)).toMatchObject({
      userId: null,
      document: { ours: true },
    });
    expect(await seedTeamRule(seeder)).toMatchObject({
      action: "updated",
      id: ids[3],
    });
  });
});
