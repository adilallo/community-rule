import { randomBytes, randomUUID } from "node:crypto";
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
import { DELETE, PATCH } from "../../app/api/rules/[id]/route";
import { PATCH as PATCH_AGREEMENT } from "../../app/api/rules/[id]/agreement/route";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

/**
 * Only the database can make two presses at the same time wait for each other.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("A guest's Finish on Postgres", () => {
  const suffix = randomUUID().slice(0, 8);
  const title = `Finish ${suffix}`;

  const newFinishId = () => randomBytes(32).toString("hex");

  function press(finishId: string, document: Record<string, unknown> = {}) {
    return POST(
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
  }

  async function finish(
    finishId: string,
    document: Record<string, unknown> = {},
  ) {
    const res = await press(finishId, document);
    expect(res.status).toBe(200);
    return ((await res.json()) as { rule: { id: string } }).rule.id;
  }

  /** What another tab of this browser sends about the saved Rule. */
  const change = (path: string, body: unknown) =>
    new NextRequest(`https://x.test/api/rules/${path}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });

  const savedRules = () => prisma.publishedRule.findMany({ where: { title } });

  // Refuses before a test writes or deletes anything.
  beforeAll(() => onThrowawayDatabase(prisma, databaseUrl, async () => {}));

  beforeEach(() => {
    vi.stubEnv("SESSION_SECRET", "test-pepper-16chars");
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
    getSessionUserMock.mockReset();
    getSessionUserMock.mockResolvedValue(null);
    cookieJar.clear();
  });

  // Not in afterAll, which also runs after a refusal.
  afterEach(async () => {
    vi.unstubAllEnvs();
    await onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
      await tx.publishedRule.deleteMany({ where: { title } });
      await tx.user.deleteMany({
        where: { email: `finish-${suffix}@example.org` },
      });
    });
  });

  afterAll(() => prisma.$disconnect());

  it("keeps one Rule with the newest answers, and this browser can delete it", async () => {
    const id = newFinishId();
    const first = await finish(id, { answer: "old" });
    cookieJar.clear();

    expect(await finish(id, { answer: "newer" })).toBe(first);
    expect(await finish(id, { answer: "newest" })).toBe(first);

    expect(await savedRules()).toMatchObject([
      { id: first, userId: null, document: { answer: "newest" } },
    ]);
    const deleted = await DELETE(
      new NextRequest(`https://x.test/api/rules/${first}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: first }) },
    );
    expect(deleted.status).toBe(200);
  });

  it("stores and logs nothing that shows the id", async () => {
    const written: string[] = [];
    for (const stream of [process.stdout, process.stderr]) {
      vi.spyOn(stream, "write").mockImplementation((chunk) => {
        written.push(String(chunk));
        return true;
      });
    }
    for (const method of ["log", "info", "warn", "error"] as const) {
      vi.spyOn(console, method).mockImplementation((...args) => {
        written.push(JSON.stringify(args));
      });
    }
    const id = newFinishId();
    const first = await press(id);
    const second = await press(id);
    const refused = await press(`${id}0`);
    vi.restoreAllMocks();

    expect([first.status, second.status, refused.status]).toEqual([
      200, 200, 400,
    ]);
    const answers = await Promise.all(
      [first, second, refused].map((res) => res.text()),
    );
    expect(written.join("\n")).not.toContain(id);
    expect(answers.join("\n")).not.toContain(id);
    expect(JSON.stringify(await savedRules())).not.toContain(id);
    expect(JSON.stringify([...cookieJar])).not.toContain(id);
  });

  it("answers with the saved Rule when it was edited since", async () => {
    const id = newFinishId();
    const first = await finish(id, { answer: "old" });
    const edited = await PATCH(
      change(first, { title, summary: null, document: { answer: "edited" } }),
      { params: Promise.resolve({ id: first }) },
    );
    expect(edited.status).toBe(200);

    const res = await press(id, { answer: "later" });

    expect(await res.json()).toMatchObject({
      kept: true,
      rule: {
        id: first,
        document: { answer: "edited" },
        agreement: { recorded: false },
      },
    });
    expect(await savedRules()).toMatchObject([
      { id: first, document: { answer: "edited" } },
    ]);
  });

  it("answers with the saved Rule when it was marked as agreed since", async () => {
    const id = newFinishId();
    const first = await finish(id, { answer: "agreed" });
    const agreed = await PATCH_AGREEMENT(
      change(`${first}/agreement`, { date: "25 April 2027", how: null }),
      { params: Promise.resolve({ id: first }) },
    );
    expect(agreed.status).toBe(200);

    const res = await press(id, { answer: "later" });

    expect(await res.json()).toMatchObject({
      kept: true,
      rule: {
        id: first,
        document: { answer: "agreed" },
        agreement: { recorded: true, date: "25 April 2027" },
      },
    });
    expect(await savedRules()).toMatchObject([
      { id: first, document: { answer: "agreed" } },
    ]);
  });

  it("does not bring a deleted Rule back", async () => {
    const id = newFinishId();
    const first = await finish(id, { answer: "old" });
    await prisma.publishedRule.delete({ where: { id: first } });
    cookieJar.clear();

    await finish(id, { answer: "new" });

    expect(await savedRules()).toMatchObject([{ document: { answer: "new" } }]);
  });

  it("keeps one Rule for presses at the same time, and refuses none", async () => {
    // The browser is known, so its limit of one Rule a minute applies.
    cookieJar.set("cr_anon_pub", randomUUID());
    const id = newFinishId();
    const ids = await Promise.all([finish(id), finish(id), finish(id)]);
    expect(new Set(ids).size).toBe(1);
    expect(await savedRules()).toHaveLength(1);

    expect((await press(newFinishId())).status).toBe(429);
  });

  it("saves another draft beside it", async () => {
    const first = await finish(newFinishId());
    cookieJar.clear();
    expect(await finish(newFinishId())).not.toBe(first);
    expect(await savedRules()).toHaveLength(2);
  });

  it("leaves a Rule alone that an account has claimed", async () => {
    const id = newFinishId();
    const first = await finish(id, { answer: "claimed" });
    const user = await prisma.user.create({
      data: { email: `finish-${suffix}@example.org` },
    });
    await claimGuestRulesForUser(user.id);
    cookieJar.clear();

    const res = await press(id, { answer: "later" });

    expect(res.status).toBe(409);
    expect(await res.text()).not.toContain("claimed");
    expect(cookieJar.has("cr_rule_claim")).toBe(false);
    expect(await savedRules()).toMatchObject([
      { id: first, userId: user.id, document: { answer: "claimed" } },
    ]);
  });
});
