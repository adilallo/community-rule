import { randomInt, randomUUID } from "node:crypto";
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

import type { CreateFlowState } from "../../app/(app)/create/types";
import { PATCH } from "../../app/api/rules/[id]/route";
import { POST as DUPLICATE } from "../../app/api/rules/[id]/duplicate/route";
import { createFlowStateForEditingPublishedRule } from "../../lib/create/beginEditingPublishedRule";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import type { CommunityPlace } from "../../lib/create/communityPlace";
import { prisma } from "../../lib/server/db";
import { publishedRuleAnalyticsColumns } from "../../lib/server/publishedRulePersist";
import { loadRuleLaunchCounts } from "../../lib/server/ruleLaunchCounts";

/**
 * Which saves bring a Rule into the launch counts, against stored rows.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Launch counts on Postgres", () => {
  let accounts: Array<{ id: string; email: string }>;
  let place: string;
  /** Not in the `Place` table: another test file empties it. */
  let listed: CommunityPlace;

  async function finishedRule(userId: string) {
    const payload = buildPublishPayload({
      title: "Fern Street Pantry",
      communityContext: "We share food.",
      communityLocation: place,
      selectedOrganizationTypeIds: ["mutualAid"],
      selectedDecisionApproachIds: ["consensus-decision-making"],
    } as CreateFlowState);
    if (payload.ok === false) throw new Error(payload.error);
    const document = JSON.parse(JSON.stringify(payload.document));
    return onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.publishedRule.create({
        data: {
          userId,
          title: payload.title,
          summary: payload.summary,
          document,
          communityPlace: listed,
          ...publishedRuleAnalyticsColumns(document),
        },
      }),
    );
  }

  /** A Duplicate as it was stored before copies were marked. Its original is gone. */
  async function olderDuplicate(owner: { id: string }) {
    const original = await finishedRule(owner.id);
    getSessionUserMock.mockResolvedValue(owner);
    const res = await DUPLICATE(
      new NextRequest(`https://x.test/api/rules/${original.id}/duplicate`, {
        method: "POST",
      }),
      { params: Promise.resolve({ id: original.id }) },
    );
    expect(res.ok).toBe(true);
    return onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
      await tx.publishedRule.delete({ where: { id: original.id } });
      const copy = await tx.publishedRule.findFirstOrThrow({
        where: { userId: owner.id },
      });
      return tx.publishedRule.update({
        where: { id: copy.id },
        data: { uneditedCopy: false },
      });
    });
  }

  /** Opens the stored Rule in the edit flow, changes it, and saves. */
  async function save(id: string, change: Partial<CreateFlowState> = {}) {
    const { title, summary, document } =
      await prisma.publishedRule.findUniqueOrThrow({ where: { id } });
    const payload = buildPublishPayload({
      ...createFlowStateForEditingPublishedRule({
        id,
        title,
        summary,
        document: document as Record<string, unknown>,
      }),
      ...change,
    });
    if (payload.ok === false) throw new Error(payload.error);
    const res = await PATCH(
      new NextRequest(`https://x.test/api/rules/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      }),
      { params: Promise.resolve({ id }) },
    );
    expect(await res.json()).toEqual({ ok: true });
  }

  /** The cell for this test's place, or undefined while it is folded. */
  async function cell() {
    const { cells } = await loadRuleLaunchCounts();
    return cells.find(
      (shown) =>
        typeof shown.place === "object" && shown.place?.id === listed.id,
    );
  }

  beforeAll(async () => {
    await onThrowawayDatabase(prisma, databaseUrl, async () => {});
  });

  beforeEach(async ({ onTestFinished }) => {
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
    vi.stubEnv("SESSION_SECRET", "test-pepper-16chars");
    const suffix = randomUUID().slice(0, 8);
    place = `Testville ${suffix}, CO`;
    accounts = Array.from({ length: 5 }, (_, i) => ({
      id: `account-${i}-${suffix}`,
      email: `account-${i}-${suffix}@example.org`,
    }));
    await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.user.createMany({ data: accounts }),
    );
    listed = {
      id: randomInt(2_000_000_000, 2_100_000_000),
      label: place,
      name: `Testville ${suffix}`,
      county: null,
      state: "Colorado",
      country: "United States",
    };

    onTestFinished(() =>
      onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
        const ids = accounts.map((account) => account.id);
        await tx.publishedRule.deleteMany({ where: { userId: { in: ids } } });
        await tx.user.deleteMany({ where: { id: { in: ids } } });
      }),
    );
  });

  afterEach(() => vi.unstubAllEnvs());

  afterAll(() => prisma.$disconnect());

  it("keeps an older duplicate out until its text changes", async () => {
    const [fifth, ...four] = accounts;
    for (const account of four) await finishedRule(account.id);
    const copy = await olderDuplicate(fifth);
    expect(copy).toMatchObject({
      orgType: null,
      communityLocation: null,
      uneditedCopy: false,
      document: { orgType: "mutualAid", communityLocation: place },
    });
    expect(await cell()).toBeUndefined();

    await save(copy.id);
    expect(await cell()).toBeUndefined();

    await save(copy.id, { title: "Elm Street Pantry" });
    expect(await cell()).toBeUndefined();

    await save(copy.id, { communityContext: "We share food and tools." });
    expect(await cell()).toEqual({
      orgType: "mutualAid",
      place: { id: listed.id, label: place },
      count: 5,
      folded: false,
    });
  });

  it.each([
    ["renamed", { title: "Elm Street Pantry" }, false],
    ["edited", { communityContext: "We share food and tools." }, true],
  ])(
    "decides on the first save of an older duplicate that is %s",
    async (_name, change, counted) => {
      const [fifth, ...four] = accounts;
      for (const account of four) await finishedRule(account.id);
      const copy = await olderDuplicate(fifth);

      await save(copy.id, change);

      expect((await cell())?.count).toBe(counted ? 5 : undefined);
      expect(
        await prisma.publishedRule.findUniqueOrThrow({
          where: { id: copy.id },
        }),
      ).toMatchObject({
        orgType: "mutualAid",
        communityLocation: place,
        uneditedCopy: !counted,
      });
    },
  );
});
