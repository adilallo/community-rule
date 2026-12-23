import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const PEPPER = "test-pepper-16chars";
const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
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
  cookies: async () => ({ get: () => undefined }),
}));

import { prisma } from "../../lib/server/db";
import { ruleExportToken } from "../../lib/server/ruleExportToken";
import { GET as EXPORT } from "../../app/api/rules/[id]/export/[format]/route";
import { DELETE as DELETE_READER } from "../../app/api/rules/[id]/stakeholders/[stakeholderId]/route";

/**
 * Mocks cannot show that a failed second write undoes the first, so these run
 * against Postgres. They add a trigger to a shared table: use a throwaway
 * database. Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Rule access writes on Postgres", () => {
  const suffix = randomUUID().slice(0, 8);
  const ruleId = `rule-${suffix}`;
  const readerId = `reader-${suffix}`;
  const owner = { id: `owner-${suffix}`, email: `owner-${suffix}@example.org` };
  const fault = `test_fault_${suffix}`;

  async function failWrites(table: string, event: string, column: string) {
    await prisma.$executeRawUnsafe(
      `CREATE FUNCTION ${fault}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'injected failure'; END $$`,
    );
    await prisma.$executeRawUnsafe(
      `CREATE TRIGGER ${fault} BEFORE ${event} ON "${table}" FOR EACH ROW WHEN (NEW."${column}" = '${ruleId}') EXECUTE FUNCTION ${fault}()`,
    );
  }

  async function allowWrites() {
    await prisma.$executeRawUnsafe(`DROP FUNCTION IF EXISTS ${fault}() CASCADE`);
  }

  function storedRule() {
    return prisma.publishedRule.findUniqueOrThrow({
      where: { id: ruleId },
      include: { stakeholders: true },
    });
  }

  function removeReader() {
    getSessionUserMock.mockResolvedValue(owner);
    return DELETE_READER(
      new NextRequest(
        `https://x.test/api/rules/${ruleId}/stakeholders/${readerId}`,
        { method: "DELETE" },
      ),
      { params: Promise.resolve({ id: ruleId, stakeholderId: readerId }) },
    );
  }

  async function openMailedLink(version: number) {
    getSessionUserMock.mockResolvedValue(null);
    const token = ruleExportToken(ruleId, PEPPER, version);
    const res = await EXPORT(
      new NextRequest(
        `https://x.test/api/rules/${ruleId}/export/md?t=${token}`,
      ),
      { params: Promise.resolve({ id: ruleId, format: "md" }) },
    );
    return res.status;
  }

  beforeEach(async () => {
    const { hostname } = new URL(databaseUrl);
    if (hostname !== "127.0.0.1" && hostname !== "localhost") {
      throw new Error("TEST_DATABASE_URL must point at this machine.");
    }
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
    vi.stubEnv("SESSION_SECRET", PEPPER);
    await prisma.user.create({ data: owner });
    await prisma.publishedRule.create({
      data: {
        id: ruleId,
        userId: owner.id,
        title: "Garden Norms",
        document: { sections: [] },
        stakeholders: {
          create: { id: readerId, email: `reader-${suffix}@example.org` },
        },
      },
    });
  });

  afterEach(async () => {
    await allowWrites();
    await prisma.user.deleteMany({ where: { id: owner.id } });
    vi.unstubAllEnvs();
  });

  afterAll(() => prisma.$disconnect());

  it("removes the reader and stops the mailed export link", async () => {
    expect(await openMailedLink(0)).toBe(200);
    expect((await removeReader()).status).toBe(200);
    expect(await storedRule()).toMatchObject({
      exportTokenVersion: 1,
      stakeholders: [],
    });
    expect(await openMailedLink(0)).toBe(401);
  });

  it("keeps the reader when the export links cannot be stopped, so a retry works", async () => {
    await failWrites("PublishedRule", "UPDATE", "id");
    expect((await removeReader()).status).toBe(500);
    expect(await storedRule()).toMatchObject({
      exportTokenVersion: 0,
      stakeholders: [{ id: readerId }],
    });

    await allowWrites();
    expect((await removeReader()).status).toBe(200);
    expect(await storedRule()).toMatchObject({
      exportTokenVersion: 1,
      stakeholders: [],
    });
    expect(await openMailedLink(0)).toBe(401);
  });
});
