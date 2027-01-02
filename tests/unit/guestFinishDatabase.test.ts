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
import { ruleIdForFinish } from "../../lib/server/hash";
import {
  claimGuestRules,
  readGuestClaimHashesFromCookie,
} from "../../lib/server/guestRuleClaim";
import { POST } from "../../app/api/rules/route";
import { DELETE, PATCH } from "../../app/api/rules/[id]/route";
import { PATCH as PATCH_AGREEMENT } from "../../app/api/rules/[id]/agreement/route";
import { shownAccountHeaders } from "../../lib/shownAccountHeader";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

/**
 * Only the database can make two presses at the same time wait for each other.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("A guest's Finish on Postgres", () => {
  const suffix = randomUUID().slice(0, 8);
  const title = `Finish ${suffix}`;

  const newFinishId = () => randomBytes(32).toString("hex");

  /** `sent` is what the browser adds: the id and the time of the press. */
  function send(
    document: Record<string, unknown>,
    sent: object,
    shownUserId?: string,
  ) {
    return POST(
      new NextRequest("https://x.test/api/rules", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-forwarded-for": `finish-${randomUUID()}`,
          ...shownAccountHeaders(shownUserId),
        },
        body: JSON.stringify({ title, summary: null, document, ...sent }),
      }),
      undefined,
    );
  }

  let pressed = 0;

  /** Without a time it is the newest press, as in a browser. */
  const press = (
    finishId: string,
    document: Record<string, unknown> = {},
    finishPressedAt = (pressed += 1),
  ) => send(document, { finishId, finishPressedAt });

  async function finish(
    finishId: string,
    document: Record<string, unknown> = {},
    finishPressedAt?: number,
  ) {
    const res = await press(finishId, document, finishPressedAt);
    expect(res.status).toBe(200);
    return ((await res.json()) as { rule: { id: string } }).rule.id;
  }

  /** Resolves once this many presses wait for a lock another holds. */
  async function pressesWait(expected: number) {
    await vi.waitFor(
      async () => {
        const [{ waiting }] = await prisma.$queryRaw<{ waiting: number }[]>`
          SELECT count(*)::int AS waiting FROM pg_stat_activity
          WHERE datname = current_database() AND wait_event_type = 'Lock'`;
        expect(waiting).toBe(expected);
      },
      { timeout: 5_000, interval: 25 },
    );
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

  it("keeps the newer answers when an older press arrives after them", async () => {
    const id = newFinishId();
    const first = await finish(id, { answer: "newer" }, 2);
    const before = await savedRules();

    const res = await press(id, { answer: "older" }, 1);

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({
      kept: true,
      rule: { id: first, title, document: { answer: "newer" } },
    });
    expect(await savedRules()).toEqual(before);
    expect(before).toHaveLength(1);

    expect(await finish(id, { answer: "newest" }, 3)).toBe(first);
    expect(await savedRules()).toMatchObject([
      { id: first, document: { answer: "newest" } },
    ]);
  });

  it("keeps the newest answers when presses arrive in the order 3, 1, 2", async () => {
    const id = newFinishId();
    const first = await finish(id, { answer: "third" }, 3);
    for (const [time, answer] of [
      [1, "first"],
      [2, "second"],
    ] as const) {
      const res = await press(id, { answer }, time);
      expect(await res.json()).toMatchObject({
        kept: true,
        rule: { id: first, document: { answer: "third" } },
      });
    }
    expect(await savedRules()).toMatchObject([
      { id: first, document: { answer: "third" } },
    ]);
  });

  it.each([
    ["the newer one is let in first", [2, 1]],
    ["the older one is let in first", [1, 2]],
  ])(
    "keeps the newer answers when two presses wait at once and %s",
    async (_, order) => {
      const id = newFinishId();
      const row = ruleIdForFinish(id, "test-pepper-16chars");
      const presses: Array<ReturnType<typeof finish>> = [];
      await prisma.$transaction(
        async (tx) => {
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${row}, 0))`;
          for (const time of order) {
            presses.push(finish(id, { answer: time }, time));
            // The lock lets them in as they came.
            await pressesWait(presses.length);
          }
        },
        { timeout: 15_000 },
      );
      expect(await Promise.all(presses)).toEqual([row, row]);
      expect(await savedRules()).toMatchObject([
        { id: row, document: { answer: 2 } },
      ]);
    },
  );

  it("changes nothing when the same press is sent twice", async () => {
    const id = newFinishId();
    // The database gives the keys back in another order.
    const document = { sections: [], note: { bb: 1, a: "same" } };
    const first = await finish(id, document, 5);
    const before = await savedRules();

    const same = await (await press(id, document, 5)).json();
    expect(same.rule.id).toBe(first);
    expect(same).not.toHaveProperty("kept");
    expect(await savedRules()).toEqual(before);

    const other = await (await press(id, { note: "other" }, 5)).json();
    expect(other).toMatchObject({ kept: true, rule: { id: first, document } });
    expect(await savedRules()).toEqual(before);
  });

  it("says so when the same press comes after the Rule was agreed", async () => {
    const id = newFinishId();
    const first = await finish(id, { answer: "agreed" }, 5);
    const agreed = await PATCH_AGREEMENT(
      change(`${first}/agreement`, { date: "25 April 2027", how: null }),
      { params: Promise.resolve({ id: first }) },
    );
    expect(agreed.status).toBe(200);
    expect(
      await (await press(id, { answer: "agreed" }, 5)).json(),
    ).toMatchObject({ kept: true, rule: { agreement: { recorded: true } } });
  });

  describe("two tabs, when the browser could not store the first one's press", () => {
    afterEach(() => {
      vi.restoreAllMocks();
      localStorage.clear();
    });

    /** Finish in a tab with its own memory and the same storage. */
    async function openTab() {
      vi.resetModules();
      const { pressGuestFinish } =
        await import("../../app/(app)/create/utils/guestFinishId");
      return (time: number) => {
        const clock = vi.spyOn(Date, "now").mockReturnValue(time);
        const sent = pressGuestFinish();
        clock.mockRestore();
        return sent;
      };
    }

    it.each([["the later press arrives first"], ["they arrive in order"]])(
      "keeps the later answers when %s",
      async (arrival) => {
        const start = Date.UTC(2027, 3, 25, 12);
        const oneTab = await openTab();
        const saved = await send({ answer: "first" }, oneTab(start));
        const { id } = (await saved.json()).rule;
        vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
          throw new Error("full");
        });
        const unseen = oneTab(start + 1_000);
        const later = (await openTab())(start + 2_000);

        const arrivals = [
          () => send({ answer: "unseen" }, unseen),
          () => send({ answer: "later" }, later),
        ];
        if (arrival === "the later press arrives first") arrivals.reverse();
        for (const arrive of arrivals) {
          expect((await arrive()).status).toBe(200);
        }

        expect(await savedRules()).toMatchObject([
          { id, document: { answer: "later" } },
        ]);
      },
    );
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
    const older = await press(id, { older: true }, 1);
    const refused = await press(`${id}0`);
    vi.restoreAllMocks();

    expect([first, second, older, refused].map((res) => res.status)).toEqual([
      200, 200, 200, 400,
    ]);
    const answers = await Promise.all(
      [first, second, older, refused].map((res) => res.text()),
    );
    expect([...written, ...answers].join("\n")).not.toContain(
      "finishPressedAt",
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

  it("applies only to the account the page shows, and counts no limit otherwise", async () => {
    const user = await prisma.user.create({
      data: { email: `finish-${suffix}@example.org` },
    });
    // The browser is known, so its limit of one Rule a minute applies.
    cookieJar.set("cr_anon_pub", randomUUID());
    const cookies = [...cookieJar];
    const sent = { finishId: newFinishId(), finishPressedAt: 1 };
    const finishFor = (shownUserId?: string) => send({}, sent, shownUserId);

    expect((await finishFor(user.id)).status).toBe(401);
    getSessionUserMock.mockResolvedValue(user);
    expect((await finishFor(`shown-${user.id}`)).status).toBe(409);
    expect(await savedRules()).toEqual([]);
    expect([...cookieJar]).toEqual(cookies);

    getSessionUserMock.mockResolvedValue(null);
    expect((await finishFor()).status).toBe(200);
    expect(await savedRules()).toMatchObject([{ userId: null }]);
  });

  it("leaves a Rule alone that an account has claimed", async () => {
    const id = newFinishId();
    const first = await finish(id, { answer: "claimed" });
    const user = await prisma.user.create({
      data: { email: `finish-${suffix}@example.org` },
    });
    await claimGuestRules(user.id, await readGuestClaimHashesFromCookie(), [
      first,
    ]);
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
