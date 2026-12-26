import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
/** This browser's cookies. An answer that never arrives sets none. */
const cookieJar = new Map<string, string>();
const getSessionUserMock = vi.fn();

// Prisma's engine does not see variables stubbed inside a Vitest worker thread,
// so the address goes in through the constructor.
vi.mock("../../lib/server/db", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return {
    prisma: new PrismaClient({
      datasourceUrl: process.env.TEST_DATABASE_URL?.trim() || undefined,
      log: [],
    }),
  };
});

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => {
      const value = cookieJar.get(name);
      return value === undefined ? undefined : { name, value };
    },
    set: (name: string, value: string) => {
      cookieJar.set(name, value);
    },
  }),
}));

import { prisma } from "../../lib/server/db";
import { claimGuestRulesForUser } from "../../lib/server/guestRuleClaim";
import { POST } from "../../app/api/rules/route";
import { DELETE } from "../../app/api/rules/[id]/route";

/**
 * Only the database's own unique index can stop two presses at the same time.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("A guest's Finish on Postgres", () => {
  const suffix = randomUUID().slice(0, 8);
  const title = `Finish ${suffix}`;

  async function finish(
    finishId: string,
    document: Record<string, unknown> = {},
  ) {
    const res = await POST(
      new NextRequest("https://x.test/api/rules", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": `finish-${randomUUID()}`,
        },
        body: JSON.stringify({ title, summary: null, document, finishId }),
      }),
      undefined,
    );
    expect(res.status).toBe(200);
    return ((await res.json()) as { rule: { id: string } }).rule.id;
  }

  const savedRules = () => prisma.publishedRule.findMany({ where: { title } });

  beforeEach(async () => {
    vi.stubEnv("SESSION_SECRET", "test-pepper-16chars");
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
    getSessionUserMock.mockReset();
    getSessionUserMock.mockResolvedValue(null);
    cookieJar.clear();
    await prisma.publishedRule.deleteMany({ where: { title } });
  });

  afterAll(async () => {
    await prisma.publishedRule.deleteMany({ where: { title } });
    await prisma.user.deleteMany({
      where: { email: `finish-${suffix}@example.org` },
    });
    await prisma.$disconnect();
    vi.unstubAllEnvs();
  });

  it("keeps one Rule with the newest answers, and this browser can delete it", async () => {
    const id = randomUUID();
    const first = await finish(id, { answer: "old" });
    cookieJar.clear();

    expect(await finish(id, { answer: "new" })).toBe(first);

    expect(await savedRules()).toMatchObject([
      { id: first, userId: null, document: { answer: "new" } },
    ]);
    const deleted = await DELETE(
      new NextRequest(`https://x.test/api/rules/${first}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: first }) },
    );
    expect(deleted.status).toBe(200);
  });

  it("keeps one Rule for presses at the same time", async () => {
    const id = randomUUID();
    const ids = await Promise.all([finish(id), finish(id), finish(id)]);
    expect(new Set(ids).size).toBe(1);
    expect(await savedRules()).toHaveLength(1);
  });

  it("saves another draft beside it", async () => {
    const first = await finish(randomUUID());
    cookieJar.clear();
    expect(await finish(randomUUID())).not.toBe(first);
    expect(await savedRules()).toHaveLength(2);
  });

  it("leaves a Rule alone that an account has claimed", async () => {
    const id = randomUUID();
    const first = await finish(id, { answer: "claimed" });
    const user = await prisma.user.create({
      data: { email: `finish-${suffix}@example.org` },
    });
    await claimGuestRulesForUser(user.id);
    cookieJar.clear();

    expect(await finish(id, { answer: "later" })).not.toBe(first);
    expect(
      await prisma.publishedRule.findUniqueOrThrow({ where: { id: first } }),
    ).toMatchObject({ userId: user.id, document: { answer: "claimed" } });
  });
});
