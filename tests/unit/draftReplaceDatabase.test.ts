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
import type { CreateFlowState } from "../../app/(app)/create/types";
import { shownAccountHeaders } from "../../lib/shownAccountHeader";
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

import { prisma } from "../../lib/server/db";
import { DELETE, GET, PUT } from "../../app/api/drafts/me/route";

/**
 * Two devices, one draft on the account, against stored rows. Skipped unless
 * TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Saving over another draft", () => {
  let owner: { id: string; email: string };

  async function save(payload: CreateFlowState, shownUserId?: string) {
    const res = await PUT(
      new NextRequest("https://x.test/api/drafts/me", {
        method: "PUT",
        headers: {
          "content-type": "application/json",
          ...shownAccountHeaders(shownUserId),
        },
        body: JSON.stringify({ payload }),
      }),
      undefined,
    );
    const body = await res.json();
    return {
      status: res.status,
      revision: body.draft?.updatedAt as string | undefined,
      anotherDraft: body.details?.anotherDraft as string | undefined,
    };
  }

  async function onAccount() {
    const { payload, updatedAt } = await prisma.ruleDraft.findUniqueOrThrow({
      where: { userId: owner.id },
    });
    return {
      title: (payload as CreateFlowState).title,
      revision: updatedAt.toISOString(),
    };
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
        await tx.user.deleteMany({ where: { id: owner.id } });
      }),
    );
  });

  afterEach(() => vi.unstubAllEnvs());

  afterAll(() => prisma.$disconnect());

  it("lets only one of two devices replace the draft both of them read", async () => {
    const first = await save({ title: "Mill Lane Tenants" });
    const [oak, fern] = await Promise.all(
      ["Oak Street Garden", "Fern Street Garden"].map((title) =>
        save({ title, serverDraftRevision: first.revision }),
      ),
    );

    expect([oak.status, fern.status].sort()).toEqual([200, 409]);
    const isOak = oak.status === 200;
    const held = await onAccount();
    expect(held.title).toBe(isOak ? "Oak Street Garden" : "Fern Street Garden");
    // The refusal names the save that got there first, so the answer is about it.
    expect((isOak ? fern : oak).anotherDraft).toBe(held.revision);
  });

  it("keeps the first of two different drafts sent at once to an empty account", async () => {
    const both = await Promise.all([
      save({ title: "Oak Street Garden" }),
      save({ title: "Fern Street Garden" }),
    ]);
    expect(both.map(({ status }) => status).sort()).toEqual([200, 409]);
  });

  it("refuses a yes about a draft that was saved again since", async () => {
    await save({ title: "Mill Lane Tenants" });
    const asked = await save({ title: "Oak Street Garden" });
    expect(asked.status).toBe(409);
    await save({
      title: "Mill Lane Tenants Union",
      serverDraftRevision: asked.anotherDraft,
    });

    const late = await save({
      title: "Oak Street Garden",
      serverDraftRevision: asked.anotherDraft,
    });
    expect(late.status).toBe(409);
    expect(await onAccount()).toEqual({
      title: "Mill Lane Tenants Union",
      revision: late.anotherDraft,
    });

    const replaced = await save({
      title: "Oak Street Garden",
      serverDraftRevision: late.anotherDraft,
    });
    expect(replaced.status).toBe(200);
    expect((await onAccount()).title).toBe("Oak Street Garden");
  });

  it("lets a saved edit delete only the save it came from, not one another device made since", async () => {
    const remove = (revision = "") =>
      DELETE(
        new NextRequest(
          `https://x.test/api/drafts/me?revision=${encodeURIComponent(revision)}`,
          { method: "DELETE" },
        ),
        undefined,
      );
    const edit = await save({ title: "Mill Lane Tenants" });
    await save({
      title: "Oak Street Garden",
      serverDraftRevision: edit.revision,
    });
    expect((await remove(edit.revision)).status).toBe(200);
    const kept = await onAccount();
    expect(kept.title).toBe("Oak Street Garden");

    await remove(kept.revision);
    expect(
      await prisma.ruleDraft.findUnique({ where: { userId: owner.id } }),
    ).toBeNull();
  });

  it("applies only to the account the page shows, and leaves every row as it was", async () => {
    const saved = await save({ title: "Mill Lane Tenants" }, owner.id);
    expect(saved.status).toBe(200);
    const rows = () =>
      prisma.ruleDraft.findMany({ where: { userId: owner.id } });
    const before = await rows();
    const shown = `shown-${owner.id}`;
    const request = (method: string, query = "") =>
      new NextRequest(`https://x.test/api/drafts/me${query}`, {
        method,
        headers: shownAccountHeaders(shown),
      });

    const answers = [
      (await GET(request("GET"), undefined)).status,
      (
        await save(
          { title: "Oak Street Garden", serverDraftRevision: saved.revision },
          shown,
        )
      ).status,
      (
        await DELETE(
          request(
            "DELETE",
            `?revision=${encodeURIComponent(saved.revision ?? "")}`,
          ),
          undefined,
        )
      ).status,
    ];

    expect(answers).toEqual([409, 409, 409]);
    expect(await rows()).toEqual(before);
    expect(before).toHaveLength(1);
  });

  it("asks nothing when two devices save the same answers at once", async () => {
    await save({ title: "Mill Lane Tenants" });
    const same = await Promise.all([
      save({ title: "Mill Lane Tenants", currentStep: "review" }),
      save({ title: "Mill Lane Tenants", currentStep: "core-values" }),
    ]);
    expect(same.map(({ status }) => status)).toEqual([200, 200]);
  });
});
