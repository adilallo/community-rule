import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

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
import { GET as LIST_MINE } from "../../app/api/rules/me/route";
import { PATCH as PATCH_AGREEMENT } from "../../app/api/rules/[id]/agreement/route";
import { PATCH as PATCH_SHARE } from "../../app/api/rules/[id]/share/route";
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
  const admin = { id: `admin-${suffix}`, email: `admin-${suffix}@example.org` };
  const fault = `test_fault_${suffix}`;

  async function failWrites(table: string, event: string, column: string) {
    await onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
      await tx.$executeRawUnsafe(
        `CREATE FUNCTION ${fault}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'injected failure'; END $$`,
      );
      await tx.$executeRawUnsafe(
        `CREATE TRIGGER ${fault} BEFORE ${event} ON "${table}" FOR EACH ROW WHEN (NEW."${column}" = '${ruleId}') EXECUTE FUNCTION ${fault}()`,
      );
    });
  }

  const dropFault = (tx: Prisma.TransactionClient) =>
    tx.$executeRawUnsafe(`DROP FUNCTION IF EXISTS ${fault}() CASCADE`);

  const allowWrites = () => onThrowawayDatabase(prisma, databaseUrl, dropFault);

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

  function patchAsAdmin(
    handler: typeof PATCH_SHARE,
    path: string,
    body: unknown,
  ) {
    getSessionUserMock.mockResolvedValue({ ...admin, sessionKind: "login" });
    return handler(
      new NextRequest(`https://x.test/api/rules/${ruleId}/${path}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
      { params: Promise.resolve({ id: ruleId }) },
    );
  }

  function loggedVisits() {
    return prisma.adminRuleReadLog.count({ where: { ruleId } });
  }

  beforeAll(async () => {
    await onThrowawayDatabase(prisma, databaseUrl, async () => {});
  });

  beforeEach(async ({ onTestFinished }) => {
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
    vi.stubEnv("SESSION_SECRET", PEPPER);
    vi.stubEnv("RULE_ADMIN_EMAILS", admin.email);
    await onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
      await tx.user.create({ data: owner });
      await tx.publishedRule.create({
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

    onTestFinished(() =>
      onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
        await dropFault(tx);
        await tx.adminRuleReadLog.deleteMany({ where: { ruleId } });
        await tx.user.deleteMany({ where: { id: owner.id } });
      }),
    );
  });

  afterEach(() => vi.unstubAllEnvs());

  afterAll(() => prisma.$disconnect());

  it("lists every Rule an account made, however many", async () => {
    await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.publishedRule.createMany({
        data: Array.from({ length: 120 }, (_, i) => ({
          userId: owner.id,
          title: `Rule ${i}`,
          document: { sections: [] },
        })),
      }),
    );
    getSessionUserMock.mockResolvedValue(owner);
    const res = await LIST_MINE(
      new NextRequest("https://x.test/api/rules/me"),
      undefined,
    );
    const { rules } = (await res.json()) as {
      rules: Array<{ id: string; hasInvitedPeople?: boolean }>;
    };
    expect(rules).toHaveLength(121);
    expect(
      rules.filter((rule) => rule.hasInvitedPeople).map((rule) => rule.id),
    ).toEqual([ruleId]);
  });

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

  describe.each<[string, () => Promise<Response>, object, object]>([
    [
      "featuring a Rule",
      () =>
        patchAsAdmin(PATCH_SHARE, "share", {
          visibility: "public_and_featured",
        }),
      { visibility: "private" },
      { visibility: "public_and_featured" },
    ],
    [
      "recording agreement",
      () =>
        patchAsAdmin(PATCH_AGREEMENT, "agreement", {
          date: "25 April 2027",
          how: "",
        }),
      { agreementRecordedAt: null, agreementDate: null },
      { agreementDate: "25 April 2027" },
    ],
  ])("an admin %s", (_name, act, before, after) => {
    it("saves the change with one log row", async () => {
      expect((await act()).status).toBe(200);
      expect(await storedRule()).toMatchObject(after);
      expect(await loggedVisits()).toBe(1);
    });

    it("saves neither when the log row fails, so a retry works", async () => {
      await failWrites("AdminRuleReadLog", "INSERT", "ruleId");
      expect((await act()).status).toBe(500);
      expect(await storedRule()).toMatchObject(before);
      expect(await loggedVisits()).toBe(0);

      await allowWrites();
      expect((await act()).status).toBe(200);
      expect(await storedRule()).toMatchObject(after);
      expect(await loggedVisits()).toBe(1);
    });

    it("saves neither when the change fails", async () => {
      await failWrites("PublishedRule", "UPDATE", "id");
      expect((await act()).status).toBe(500);
      expect(await storedRule()).toMatchObject(before);
      expect(await loggedVisits()).toBe(0);
    });
  });
});
