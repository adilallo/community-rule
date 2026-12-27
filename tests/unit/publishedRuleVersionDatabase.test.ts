import { randomUUID } from "node:crypto";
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
  getRuleReader: async () => ({
    user: await getSessionUserMock(),
    isInviteSession: false,
  }),
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined, set: () => undefined }),
}));

import { PATCH as PATCH_AGREEMENT } from "../../app/api/rules/[id]/agreement/route";
import { GET, PATCH } from "../../app/api/rules/[id]/route";
import { PATCH as PATCH_SHARE } from "../../app/api/rules/[id]/share/route";
import { POST } from "../../app/api/rules/route";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { buildPublishPayload } from "../../lib/create/buildPublishPayload";
import { createFlowStateFromPublishedRule } from "../../lib/create/publishedDocumentToCreateFlowState";
import { publishedRuleVersion } from "../../lib/create/publishedRuleVersion";
import { prisma } from "../../lib/server/db";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

/**
 * What a save sends and what the server gives back later must have one version,
 * or everyone would be warned about their own save. Skipped unless
 * TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("The version of a stored Rule", () => {
  let owner: { id: string; email: string };

  type Handler = typeof PATCH;
  async function send(
    handler: Handler,
    ruleId: string,
    method: string,
    body?: unknown,
  ) {
    const res = await handler(
      new NextRequest(`https://x.test/api/rules/${ruleId}`, {
        method,
        headers: { "content-type": "application/json" },
        ...(body ? { body: JSON.stringify(body) } : {}),
      }),
      { params: Promise.resolve({ id: ruleId }) },
    );
    expect(res.status).toBe(200);
    return res.json();
  }

  async function storedVersion(ruleId: string) {
    return publishedRuleVersion((await send(GET, ruleId, "GET")).rule);
  }

  function payloadOf(state: CreateFlowState) {
    const payload = buildPublishPayload(state);
    if (payload.ok === false) throw new Error(payload.error);
    const { title, summary, document } = payload;
    return { title, summary: summary ?? null, document };
  }

  beforeAll(async () => {
    await onThrowawayDatabase(prisma, databaseUrl, async () => {});
  });

  beforeEach(async ({ onTestFinished }) => {
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
    vi.stubEnv("SESSION_SECRET", "test-pepper-16chars");
    const suffix = randomUUID().slice(0, 8);
    owner = { id: `owner-${suffix}`, email: `owner-${suffix}@example.org` };
    await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.user.create({ data: owner }),
    );
    getSessionUserMock.mockResolvedValue(owner);

    onTestFinished(() =>
      onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
        await tx.publishedRule.deleteMany({ where: { userId: owner.id } });
        await tx.user.deleteMany({ where: { id: owner.id } });
      }),
    );
  });

  afterEach(() => vi.unstubAllEnvs());

  afterAll(() => prisma.$disconnect());

  it("is the same for what was sent and what comes back, and stays with an agreement and new sharing", async () => {
    const answers: CreateFlowState = {
      title: "Fern Street Garden",
      communityContext: "We grow food on a shared lot. ",
      communityLocation: "Denver",
      selectedCoreValueIds: ["own-care"],
      coreValuesChipsSnapshot: [
        { id: "own-care", label: "Care", state: "selected" },
      ],
      coreValueDetailsByChipId: {
        "own-care": { meaning: "We check in.", signals: "" },
      },
    };
    const first = payloadOf(answers);
    const res = await POST(
      new NextRequest("https://x.test/api/rules", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...first, summary: first.summary ?? undefined }),
      }),
      undefined,
    );
    expect(res.status).toBe(200);
    const ruleId = (await res.json()).rule.id as string;
    expect(await storedVersion(ruleId)).toBe(publishedRuleVersion(first));

    // An edit does not know the place, and the server keeps it.
    const second = payloadOf({
      ...answers,
      title: "Fern Street Farm",
      communityLocation: undefined,
    });
    await send(PATCH, ruleId, "PATCH", second);
    const saved = publishedRuleVersion(second);
    expect(saved).not.toBe(publishedRuleVersion(first));
    expect(await storedVersion(ruleId)).toBe(saved);

    await send(PATCH_AGREEMENT, ruleId, "PATCH", {
      date: "25 April 2027",
      how: "Show of hands",
    });
    expect(await storedVersion(ruleId)).toBe(saved);
    await send(PATCH_SHARE, ruleId, "PATCH", {
      visibility: "shared_by_link",
      communityAgreed: true,
    });
    expect(await storedVersion(ruleId)).toBe(saved);
  });

  it("is the same for a stored Rule with a section of something no longer in it", async () => {
    const section = (id: string) => [
      { kind: "text", id, blockTitle: "Loans", placeholderText: "Two weeks." },
    ];
    const rule = await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.publishedRule.create({
        data: {
          userId: owner.id,
          title: "Fern Street Garden",
          summary: "We grow food on a shared lot.",
          document: {
            coreValues: [
              { chipId: "care", label: "Care", meaning: "", signals: "" },
            ],
            customMethodCardFieldBlocksById: {
              care: section("b-care"),
              "tool-library": section("b-tools"),
            },
          },
        },
      }),
    );
    const { rule: answer } = await send(GET, rule.id, "GET");
    expect(
      Object.keys(answer.document.customMethodCardFieldBlocksById),
    ).toEqual(["care"]);
    for (const opened of [rule, answer]) {
      expect(createFlowStateFromPublishedRule(opened).editingRuleVersion).toBe(
        await storedVersion(rule.id),
      );
    }
  });
});
