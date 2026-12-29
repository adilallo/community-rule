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

const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
const getSessionUserMock = vi.fn();
const heldClaimMock = vi.fn();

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

vi.mock("../../lib/server/guestRuleClaim", () => ({
  browserHoldsClaimForHash: async (hash: string | null) =>
    hash !== null && hash === heldClaimMock(),
}));

import { PATCH } from "../../app/api/rules/[id]/route";
import { PATCH as PATCH_AGREEMENT } from "../../app/api/rules/[id]/agreement/route";
import { prisma } from "../../lib/server/db";
import { lockUploads } from "../../lib/server/uploads/uploadsLock";

/**
 * What else can happen to a finished Rule while an edit of it is being saved.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Saving an edited Rule on Postgres", () => {
  const suffix = randomUUID().slice(0, 8);
  const title = `Race ${suffix}`;
  const stored = { sections: [], coreValues: [], note: "agreed words" };
  const edited = { ...stored, note: "new words" };
  let owner: { id: string; email: string };
  let other: { id: string; email: string };

  const create = (data: Partial<Prisma.PublishedRuleUncheckedCreateInput>) =>
    prisma.publishedRule.create({
      data: { userId: owner.id, title, document: stored, ...data },
    });
  const read = (id: string) =>
    prisma.publishedRule.findUniqueOrThrow({ where: { id } });

  const send = (route: typeof PATCH, id: string, body: unknown) =>
    route(
      new NextRequest(`https://x.test/api/rules/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
      { params: Promise.resolve({ id }) },
    );
  const save = (id: string, document: object) =>
    send(PATCH, id, { title, summary: null, document });
  async function agree(id: string, date: string) {
    const res = await send(PATCH_AGREEMENT, id, { date, how: null });
    expect(res.status).toBe(200);
  }

  /** Resolves once this many requests wait for a lock another holds. */
  const requestsWait = (expected: number) =>
    vi.waitFor(
      async () => {
        const [{ waiting }] = await prisma.$queryRaw<{ waiting: number }[]>`
          SELECT count(*)::int AS waiting FROM pg_stat_activity
          WHERE datname = current_database() AND wait_event_type = 'Lock'`;
        expect(waiting).toBe(expected);
      },
      { timeout: 5_000, interval: 25 },
    );

  /**
   * Stops a save after it has checked who is asking and before it writes, and
   * runs `meanwhile` there.
   */
  async function saveAround(
    id: string,
    document: object,
    meanwhile: () => Promise<unknown>,
  ) {
    let saving: ReturnType<typeof save> | undefined;
    await prisma.$transaction(
      async (tx) => {
        await lockUploads(tx);
        saving = save(id, document);
        await requestsWait(1);
        await meanwhile();
      },
      { timeout: 15_000 },
    );
    return saving!;
  }

  beforeAll(() => onThrowawayDatabase(prisma, databaseUrl, async () => {}));

  beforeEach(async () => {
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
    vi.stubEnv("SESSION_SECRET", "test-pepper-16chars");
    [owner, other] = await Promise.all(
      ["owner", "other"].map((name) =>
        prisma.user.create({
          data: { email: `race-${name}-${suffix}@example.org` },
        }),
      ),
    );
    getSessionUserMock.mockReset().mockResolvedValue(owner);
    heldClaimMock.mockReset().mockReturnValue(undefined);
  });

  // Not in afterAll, which also runs after a refusal.
  afterEach(async () => {
    vi.unstubAllEnvs();
    await onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
      await tx.publishedRule.deleteMany({ where: { title } });
      await tx.user.deleteMany({
        where: { email: { endsWith: `${suffix}@example.org` } },
      });
    });
  });

  afterAll(() => prisma.$disconnect());

  it("says the words changed when an agreement arrives before the new ones are written", async () => {
    const { id } = await create({});
    const res = await saveAround(id, edited, () => agree(id, "2027-04-25"));
    expect(await res.json()).toEqual({ ok: true, agreementChanged: true });
    expect(await read(id)).toMatchObject({
      document: edited,
      agreementDate: "2027-04-25",
      agreementRecordedAt: expect.any(Date),
      agreementChanged: true,
    });
  });

  it("waits for an agreement that is still being recorded", async () => {
    const { id } = await create({});
    let saving: ReturnType<typeof save> | undefined;
    await prisma.$transaction(
      async (tx) => {
        await tx.publishedRule.update({
          where: { id },
          data: {
            agreementRecordedAt: new Date(),
            agreementDate: "2027-04-25",
          },
        });
        saving = save(id, edited);
        await requestsWait(1);
      },
      { timeout: 15_000 },
    );
    expect(await (await saving!).json()).toEqual({
      ok: true,
      agreementChanged: true,
    });
    expect(await read(id)).toMatchObject({
      document: edited,
      agreementDate: "2027-04-25",
      agreementChanged: true,
    });
  });

  it("leaves an agreement to the new words unmarked", async () => {
    const { id } = await create({
      agreementRecordedAt: new Date(),
      agreementDate: "2027-01-10",
    });
    let saving: ReturnType<typeof save> | undefined;
    let agreeing: Promise<void> | undefined;
    await prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT "id" FROM "PublishedRule" WHERE "id" = ${id} FOR UPDATE`;
        // Postgres lets them in as they came.
        saving = save(id, edited);
        await requestsWait(1);
        agreeing = agree(id, "2027-04-25");
        await requestsWait(2);
      },
      { timeout: 15_000 },
    );
    expect(await (await saving!).json()).toEqual({
      ok: true,
      agreementChanged: true,
    });
    await agreeing;
    expect(await read(id)).toMatchObject({
      document: edited,
      agreementDate: "2027-04-25",
      agreementChanged: false,
    });
  });

  it("leaves an agreement unmarked when the save changes nothing", async () => {
    const { id } = await create({});
    const res = await saveAround(id, stored, () => agree(id, "2027-04-25"));
    expect(await res.json()).toEqual({ ok: true });
    expect(await read(id)).toMatchObject({
      document: stored,
      agreementDate: "2027-04-25",
      agreementChanged: false,
    });
  });

  it("answers 404 when the Rule is deleted before the save", async () => {
    const { id } = await create({});
    const res = await saveAround(id, edited, () =>
      prisma.publishedRule.delete({ where: { id } }),
    );
    expect(res.status).toBe(404);
  });

  describe("when a guest's Rule goes into an account before the save", () => {
    const claimTokenHash = `claim-${suffix}`;

    /** The guest's browser saves, and the Rule becomes this person's. */
    async function saveWhileClaimedBy(userId: string) {
      heldClaimMock.mockReturnValue(claimTokenHash);
      const { id } = await create({ userId: null, claimTokenHash });
      const res = await saveAround(id, edited, () =>
        prisma.publishedRule.update({
          where: { id },
          data: { userId, claimTokenHash: null },
        }),
      );
      return [res.status, (await read(id)).document];
    }

    it("changes nothing without a login", async () => {
      getSessionUserMock.mockResolvedValue(null);
      expect(await saveWhileClaimedBy(owner.id)).toEqual([401, stored]);
    });

    it("changes nothing in somebody else's account", async () => {
      expect(await saveWhileClaimedBy(other.id)).toEqual([404, stored]);
    });

    it("still saves in the person's own account", async () => {
      expect(await saveWhileClaimedBy(owner.id)).toEqual([200, edited]);
    });
  });
});
