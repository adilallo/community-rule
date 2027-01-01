import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import {
  afterAll,
  afterEach,
  beforeAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";

vi.mock("../../lib/server/db", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return {
    prisma: new PrismaClient({
      datasourceUrl: process.env.TEST_DATABASE_URL?.trim() || undefined,
      log: [],
    }),
  };
});

import { prisma } from "../../lib/server/db";
import { findNewestGuestRule } from "../../lib/server/guestRuleClaim";

/**
 * Which finished Rule Home shows to someone who is not logged in.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")(
  "The Rule finished last on Postgres",
  () => {
    const suffix = randomUUID().slice(0, 8);
    const DAY_MS = 86_400_000;
    const hash = (name: string) => `${name}-${suffix}`.padEnd(64, "0");
    let userId = "";

    const finish = (
      name: string,
      daysAgo: number,
      data: Partial<Prisma.PublishedRuleUncheckedCreateInput> = {},
    ) =>
      prisma.publishedRule.create({
        data: {
          title: `${name} ${suffix}`,
          document: { sections: [] },
          claimTokenHash: hash(name),
          createdAt: new Date(Date.now() - daysAgo * DAY_MS),
          ...data,
        },
      });
    const newestOf = async (...names: string[]) =>
      (await findNewestGuestRule(names.map(hash)))?.title.split(" ")[0] ?? null;

    // Refuses before a test writes or deletes anything.
    beforeAll(async () => {
      await onThrowawayDatabase(prisma, databaseUrl, async () => {});
      const user = await prisma.user.create({
        data: { email: `newest-${suffix}@example.org` },
      });
      userId = user.id;
    });
    afterEach(() =>
      prisma.publishedRule.deleteMany({
        where: { title: { endsWith: suffix } },
      }),
    );
    afterAll(async () => {
      await prisma.user.deleteMany({ where: { id: userId } });
      await prisma.$disconnect();
    });

    it("is the newest, in any order of the list, and only from the list", async () => {
      await finish("garden", 2);
      await finish("library", 1);
      await finish("stranger", 0);
      expect(await newestOf("garden", "library")).toBe("library");
      expect(await newestOf("library", "garden")).toBe("library");
      expect(await newestOf("nobody")).toBeNull();
    });

    it("stays the same when an older one is edited", async () => {
      const older = await finish("garden", 2);
      await finish("library", 1);
      await prisma.publishedRule.update({
        where: { id: older.id },
        data: { summary: "New words" },
      });
      expect(await newestOf("garden", "library")).toBe("library");
    });

    it("gives way to the next one when it is removed", async () => {
      await finish("garden", 2);
      const newest = await finish("library", 1);
      await prisma.publishedRule.delete({ where: { id: newest.id } });
      expect(await newestOf("garden", "library")).toBe("garden");
    });

    it("leaves out one in an account, one being deleted and one past 30 days", async () => {
      await finish("claimed", 0, { userId });
      await finish("leaving", 0, { deletingSince: new Date() });
      await finish("expired", 30.01);
      expect(await newestOf("claimed", "leaving", "expired")).toBeNull();
      await finish("lasting", 29.99);
      expect(await newestOf("claimed", "leaving", "expired", "lasting")).toBe(
        "lasting",
      );
    });
  },
);
