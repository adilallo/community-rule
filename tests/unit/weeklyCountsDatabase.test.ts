import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
const getSessionUserMock = vi.fn();
const sendInviteMock = vi.fn();
const sendSaveLinkMock = vi.fn();
const sendCopyMock = vi.fn();
/** Counts nobody waits for, so a test can. */
const pending = vi.hoisted(() => [] as Promise<void>[]);
/** Holds a first invitation's count back, as a slow database would. */
const beforeCountMock = vi.hoisted(() => vi.fn());

vi.mock("../../lib/server/db", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return {
    prisma: new PrismaClient({
      datasourceUrl: process.env.TEST_DATABASE_URL?.trim() || undefined,
      log: [],
    }).$extends({
      query: {
        publishedRule: {
          // Prisma fills this in outside JavaScript, where the test's clock
          // does not reach.
          create({ args, query }) {
            args.data.createdAt ??= new Date();
            return query(args);
          },
        },
      },
    }),
  };
});

vi.mock("../../lib/server/weeklyCounts", async (original) => {
  const real = await original<typeof import("../../lib/server/weeklyCounts")>();
  return {
    ...real,
    countFirstInvite: (id: string) => {
      const counted = Promise.resolve(beforeCountMock(id)).then(() =>
        real.countFirstInvite(id),
      );
      pending.push(counted);
      return counted;
    },
  };
});

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
}));

vi.mock("../../lib/server/mail", () => ({
  sendRuleStakeholderInviteEmail: (...args: unknown[]) =>
    sendInviteMock(...args),
  sendMagicLinkEmail: async () => {},
  sendSaveProgressEmail: (...args: unknown[]) => sendSaveLinkMock(...args),
  checkDeletedRuleMailServer: async () => {},
  sendDeletedRuleEmail: (...args: unknown[]) => sendCopyMock(...args),
}));

vi.mock("next/headers", () => {
  const jar = new Map<string, string>();
  return {
    cookies: async () => ({
      get: (name: string) =>
        jar.has(name) ? { name, value: jar.get(name) } : undefined,
      set: (name: string, value: string) => jar.set(name, value),
      delete: (name: string) => jar.delete(name),
    }),
  };
});

import { POST as REQUEST_LINK } from "../../app/api/auth/magic-link/request/route";
import { POST as PUBLISH } from "../../app/api/rules/route";
import { POST as DUPLICATE } from "../../app/api/rules/[id]/duplicate/route";
import { DELETE as REMOVE } from "../../app/api/rules/[id]/stakeholders/[stakeholderId]/route";
import { POST as INVITE } from "../../app/api/rules/[id]/stakeholders/route";
import { logger } from "../../lib/logger";
import { prisma } from "../../lib/server/db";
import { deleteFinishedRule } from "../../lib/server/ruleDeletion";
import {
  countFinishedRule,
  countStartedRule,
  loadWeeklyCounts,
} from "../../lib/server/weeklyCounts";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

/** Monday 3 February 2031. Far ahead, so other tests' Rules stay out of it. */
const WEEK = "2031-02-03";
const NEXT_WEEK = "2031-02-10";
const SUNDAY_EVENING = "2031-02-09T20:00:00-07:00";

/**
 * What reaches the weekly totals, against stored rows: Postgres works out the
 * week. Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Weekly counts on Postgres", () => {
  let owner: { id: string; email: string };
  let network: string;
  /** Only then is there something to clear away, and a database to do it in. */
  let started = false;

  const document = { apple: "A sketch." };

  function clock(at: string) {
    vi.setSystemTime(new Date(at));
  }

  function post(path: string, body?: unknown) {
    return new NextRequest(`https://x.test${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": network,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  }

  function publish(stakeholderEmails: string[] = [], title = "Juniper Street") {
    return PUBLISH(
      post("/api/rules", { title, summary: " ", document, stakeholderEmails }),
      undefined,
    );
  }

  async function finishedRuleId(
    stakeholderEmails: string[] = [],
    title?: string,
  ) {
    const res = await publish(stakeholderEmails, title);
    expect(res.status).toBe(200);
    return (await res.json()).rule.id as string;
  }

  async function invite(ruleId: string, email = "rosa@example.org") {
    const res = await INVITE(
      post(`/api/rules/${ruleId}/stakeholders`, { email }),
      { params: Promise.resolve({ id: ruleId }) },
    );
    await Promise.all(pending);
    return res;
  }

  function requestSaveLink(email: string) {
    return REQUEST_LINK(
      post("/api/auth/magic-link/request", {
        email,
        next: "/create/review?syncDraft=1",
        draft: { title: "Juniper Street", communitySaveEmail: email },
      }),
      undefined,
    );
  }

  async function totals(week = WEEK) {
    const row = await prisma.weeklyCount.findUnique({
      where: { weekStart: new Date(week) },
      omit: { weekStart: true },
    });
    return row ?? { started: 0, saveLinks: 0, finished: 0, firstInvited: 0 };
  }

  const FAR_WEEKS = { weekStart: { gte: new Date("2030-01-01") } };

  /** On the client the routes write with, so their database is the one checked. */
  async function begin(url: string) {
    started = false;
    const suffix = randomUUID().slice(0, 8);
    const next = {
      id: `weekly-owner-${suffix}`,
      email: `weekly-owner-${suffix}@example.org`,
    };
    await onThrowawayDatabase(prisma, url, async (tx) => {
      await tx.user.create({ data: next });
      await tx.weeklyCount.deleteMany({ where: FAR_WEEKS });
    });
    owner = next;
    network = `network-${suffix}`;
    started = true;
  }

  async function clearAway(url: string) {
    if (!started) return;
    await onThrowawayDatabase(prisma, url, async (tx) => {
      await tx.publishedRule.deleteMany({
        where: { OR: [{ userId: owner.id }, { title: network }] },
      });
      await tx.deletedRuleCopy.deleteMany({ where: { title: network } });
      await tx.magicLinkToken.deleteMany({
        where: { email: { endsWith: owner.email } },
      });
      await tx.user.delete({ where: { id: owner.id } });
      await tx.weeklyCount.deleteMany({ where: FAR_WEEKS });
    });
    started = false;
  }

  beforeEach(async () => {
    await begin(databaseUrl);
    vi.useFakeTimers({
      toFake: ["Date"],
      now: new Date("2031-02-05T12:00:00Z"),
    });
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
    vi.stubEnv("SESSION_SECRET", "test-pepper-16chars");
    getSessionUserMock.mockResolvedValue(owner);
    sendInviteMock.mockReset().mockResolvedValue(undefined);
    sendSaveLinkMock.mockReset().mockResolvedValue(undefined);
    sendCopyMock.mockReset().mockResolvedValue(undefined);
    beforeCountMock.mockReset();
    pending.length = 0;
  });

  afterEach(async () => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    await clearAway(databaseUrl);
  });

  afterAll(() => prisma.$disconnect());

  it.each([
    ["the development port", { port: "5432" }],
    ["no port", { port: "" }],
    ["another database", { pathname: "/something_else" }],
  ])("writes and deletes nothing when the address has %s", async (_, part) => {
    const wrong = Object.assign(new URL(databaseUrl), part).href;
    const refused = "throwaway database";
    const stored = () =>
      Promise.all([
        prisma.user.findMany({
          where: { email: { startsWith: "weekly-owner-" } },
        }),
        prisma.publishedRule.findMany({ where: { userId: owner.id } }),
        prisma.magicLinkToken.findMany({
          where: { email: { endsWith: owner.email } },
        }),
        prisma.weeklyCount.findMany({ where: FAR_WEEKS }),
      ]);
    await finishedRuleId();
    await requestSaveLink(`save-${owner.email}`);
    const before = await stored();
    expect(before.map((rows) => rows.length > 0)).not.toContain(false);

    await expect(clearAway(wrong)).rejects.toThrow(refused);
    expect(await stored()).toEqual(before);
    await expect(begin(wrong)).rejects.toThrow(refused);
    // What afterEach does after a refused start, here with the right address.
    await clearAway(databaseUrl);
    const after = await stored();
    started = true;
    expect(after).toEqual(before);
  });

  describe("the week", () => {
    it.each([
      ["the last minute of a winter Sunday", "2031-02-10T06:59:59Z", WEEK],
      ["the first of a winter Monday", "2031-02-10T07:00:00Z", NEXT_WEEK],
      [
        "the last minute of a summer Sunday",
        "2031-07-14T05:59:59Z",
        "2031-07-07",
      ],
      ["the first of a summer Monday", "2031-07-14T06:00:00Z", "2031-07-14"],
      [
        "the Sunday the clocks go forward",
        "2031-03-10T05:59:59Z",
        "2031-03-03",
      ],
      ["the Monday after it", "2031-03-10T06:00:00Z", "2031-03-10"],
      ["the Sunday the clocks go back", "2031-11-03T06:59:59Z", "2031-10-27"],
      ["the Monday after that", "2031-11-03T07:00:00Z", "2031-11-03"],
    ])("puts %s in the Denver week", async (_name, at, week) => {
      clock(at);
      await countStartedRule();
      expect(
        await prisma.weeklyCount.findMany({
          where: FAR_WEEKS,
        }),
      ).toEqual([
        expect.objectContaining({ weekStart: new Date(week), started: 1 }),
      ]);
    });
  });

  it("loses none of 25 events at the same moment", async () => {
    await Promise.all(Array.from({ length: 25 }, countStartedRule));
    expect(await totals()).toMatchObject({ started: 25 });
  });

  describe("the start", () => {
    it("counts nothing before it", async () => {
      vi.stubEnv("WEEKLY_COUNTS_START", "2031-02-05T06:00:00-07:00");
      clock("2031-02-05T12:59:59Z");
      await countStartedRule();
      await requestSaveLink(`early-${owner.email}`);
      expect(sendSaveLinkMock).toHaveBeenCalledTimes(1);
      const ruleId = await finishedRuleId(["rosa@example.org"]);
      await Promise.all(pending);
      expect(await totals()).toMatchObject({ started: 0, saveLinks: 0 });

      clock("2031-02-05T13:00:00Z");
      await countStartedRule();
      await invite(ruleId, "dev@example.org");
      expect(await totals()).toEqual({
        started: 1,
        saveLinks: 0,
        finished: 0,
        firstInvited: 0,
      });
    });

    it("lists every week since then, newest first, also the quiet ones", async () => {
      vi.stubEnv("WEEKLY_COUNTS_START", "2031-02-05T06:00:00-07:00");
      expect(await loadWeeklyCounts()).toEqual([]);

      clock("2031-02-06T12:00:00Z");
      await countStartedRule();
      clock("2031-02-18T12:00:00Z");
      const quiet = { started: 0, saveLinks: 0, finished: 0, firstInvited: 0 };
      expect(await loadWeeklyCounts()).toEqual([
        { ...quiet, weekStart: "2031-02-17" },
        { ...quiet, weekStart: NEXT_WEEK },
        { ...quiet, weekStart: WEEK, started: 1 },
      ]);
    });
  });

  describe("save links", () => {
    it("counts a second one to the same address once", async () => {
      const email = `save-${owner.email}`;
      expect((await requestSaveLink(email)).status).toBe(200);
      clock("2031-02-05T12:05:00Z");
      expect((await requestSaveLink(email)).status).toBe(200);
      expect(sendSaveLinkMock).toHaveBeenCalledTimes(2);
      expect(await totals()).toMatchObject({ saveLinks: 1 });
    });

    it("counts one after an ordinary login link to that address", async () => {
      const email = `login-${owner.email}`;
      await REQUEST_LINK(
        post("/api/auth/magic-link/request", { email }),
        undefined,
      );
      expect(await totals()).toMatchObject({ saveLinks: 0 });
      clock("2031-02-05T12:05:00Z");
      await requestSaveLink(email);
      expect(await totals()).toMatchObject({ saveLinks: 1 });
    });

    it("does not count one the mail server refused", async () => {
      sendSaveLinkMock.mockRejectedValue(new Error("refused"));
      vi.spyOn(logger, "error").mockImplementation(() => {});
      await requestSaveLink(`refused-${owner.email}`);
      expect(sendSaveLinkMock).toHaveBeenCalledTimes(1);
      expect(await totals()).toMatchObject({ saveLinks: 0 });
    });
  });

  describe("finished Rules", () => {
    it("counts one once when Finish is pressed twice", async () => {
      await publish();
      expect(await (await publish()).json()).toMatchObject({
        alreadySaved: true,
      });
      expect(await totals()).toMatchObject({ finished: 1 });
    });

    it("counts one finished without an account", async () => {
      getSessionUserMock.mockResolvedValue(null);
      expect((await publish([], network)).status).toBe(200);
      expect(await totals()).toMatchObject({ finished: 1 });
    });

    it("counts it once when Finish is pressed twice, and keeps the later answers", async () => {
      getSessionUserMock.mockResolvedValue(null);
      // Past the test above, whose Rule used up this browser's minute.
      clock("2031-02-05T12:05:00Z");
      const finishId = randomUUID().replaceAll("-", "").repeat(2);
      const press = (apple: string, finishPressedAt: number) =>
        PUBLISH(
          post("/api/rules", {
            title: network,
            summary: null,
            document: { apple },
            finishId,
            finishPressedAt,
          }),
          undefined,
        );
      const first = await press("A sketch.", 1);
      const second = await press("A drawing.", 2);
      expect([first.status, second.status]).toEqual([200, 200]);
      expect(await second.json()).not.toHaveProperty("kept");
      expect(
        await prisma.publishedRule.findMany({ where: { title: network } }),
      ).toMatchObject([
        { document: { apple: "A drawing." }, awaitsFirstInvite: true },
      ]);
      expect(await totals()).toMatchObject({ finished: 1 });
    });

    it("tells the browser nothing about the mark and leaves the last change alone", async () => {
      const res = await publish(["rosa@example.org"]);
      const body = await res.json();
      expect(Object.keys(body.rule).sort()).toEqual([
        "createdAt",
        "id",
        "summary",
        "title",
      ]);
      const before = await prisma.publishedRule.findUniqueOrThrow({
        where: { id: body.rule.id },
      });
      await countFinishedRule(body.rule.id);
      const after = await prisma.publishedRule.findUniqueOrThrow({
        where: { id: body.rule.id },
      });
      expect(after.updatedAt).toEqual(before.updatedAt);
    });

    it("keeps the Rule, sends the invitation and names nobody in the log when counting fails", async () => {
      const logged = vi.spyOn(logger, "error").mockImplementation(() => {});
      await onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
        await tx.$executeRawUnsafe(`CREATE FUNCTION refuse_weekly_count()
          RETURNS trigger AS $$ BEGIN RAISE EXCEPTION 'refused'; END $$ LANGUAGE plpgsql`);
        await tx.$executeRawUnsafe(`CREATE TRIGGER refuse_weekly_count
          BEFORE INSERT ON "WeeklyCount" FOR EACH ROW
          WHEN (NEW."weekStart" > '2030-01-01')
          EXECUTE FUNCTION refuse_weekly_count()`);
      });
      let ruleId: string;
      try {
        ruleId = await finishedRuleId(["rosa@example.org"]);
      } finally {
        await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
          tx.$executeRawUnsafe(`DROP FUNCTION refuse_weekly_count CASCADE`),
        );
      }

      expect(sendInviteMock).toHaveBeenCalledTimes(1);
      // The mark went back with the failed total, so the invitation cannot
      // count for a Rule that is not in the finished total.
      expect(
        await prisma.publishedRule.findUnique({
          where: { id: ruleId },
          select: { awaitsFirstInvite: true },
        }),
      ).toEqual({ awaitsFirstInvite: false });
      expect(logged).toHaveBeenCalledTimes(1);
      expect(logged.mock.calls[0]).toEqual([
        {
          scope: "weeklyCounts",
          message: "One event is missing from this total",
          total: "finished",
          error: "PrismaClientKnownRequestError",
          code: "P2010",
        },
      ]);
    });

    it("does not keep Finish waiting for a table that is locked", async () => {
      let release!: () => void;
      const held = new Promise<void>((resolve) => {
        release = resolve;
      });
      let locked!: () => void;
      const isLocked = new Promise<void>((resolve) => {
        locked = resolve;
      });
      const holder = prisma.$transaction(
        async (tx) => {
          await tx.$executeRaw`LOCK TABLE "WeeklyCount" IN EXCLUSIVE MODE`;
          locked();
          await held;
        },
        { timeout: 10_000 },
      );
      await isLocked;

      const began = performance.now();
      await finishedRuleId();
      const waited = performance.now() - began;
      release();
      await holder;

      expect(waited).toBeLessThan(2_000);
      await vi.waitFor(async () =>
        expect(await totals()).toMatchObject({ finished: 1 }),
      );
    });
  });

  describe("a first invitation", () => {
    it("counts one sent at Finish, however many people it goes to", async () => {
      await finishedRuleId([
        "rosa@example.org",
        "dev@example.org",
        "kai@example.org",
      ]);
      await Promise.all(pending);
      expect(await totals()).toMatchObject({ finished: 1, firstInvited: 1 });
    });

    it("belongs to the week the Rule was finished", async () => {
      clock(SUNDAY_EVENING);
      const ruleId = await finishedRuleId();
      clock("2031-02-11T12:00:00-07:00");
      await invite(ruleId);
      expect(await totals()).toMatchObject({ finished: 1, firstInvited: 1 });
      expect(await totals(NEXT_WEEK)).toMatchObject({ firstInvited: 0 });
    });

    it.each([
      ["on day 6", "2031-02-11T12:00:00Z", 1],
      ["one second before seven days are over", "2031-02-12T11:59:59Z", 1],
      ["one second after them", "2031-02-12T12:00:01Z", 0],
      ["on day 8", "2031-02-13T12:00:00Z", 0],
    ])("sent %s", async (_name, at, firstInvited) => {
      const ruleId = await finishedRuleId();
      clock(at);
      expect((await invite(ruleId)).status).toBe(201);
      expect(await totals()).toMatchObject({ finished: 1, firstInvited });
    });

    it("counts neither a copy nor its invitation", async () => {
      const ruleId = await finishedRuleId();
      const copy = await DUPLICATE(post(`/api/rules/${ruleId}/duplicate`), {
        params: Promise.resolve({ id: ruleId }),
      });
      const { rule } = await copy.json();
      expect(rule.id).not.toBe(ruleId);
      expect((await invite(rule.id)).status).toBe(201);
      expect(await totals()).toMatchObject({ finished: 1, firstInvited: 0 });
    });

    it("does not count a second person, or someone removed and invited again", async () => {
      const ruleId = await finishedRuleId();
      await invite(ruleId);
      await invite(ruleId, "dev@example.org");
      const rosa = await prisma.ruleStakeholder.findFirstOrThrow({
        where: { ruleId, email: "rosa@example.org" },
      });
      const removed = await REMOVE(
        new NextRequest(
          `https://x.test/api/rules/${ruleId}/stakeholders/${rosa.id}`,
          { method: "DELETE" },
        ),
        { params: Promise.resolve({ id: ruleId, stakeholderId: rosa.id }) },
      );
      expect(removed.status).toBe(200);
      clock("2031-02-06T12:00:00Z");
      expect((await invite(ruleId)).status).toBe(201);
      expect(sendInviteMock).toHaveBeenCalledTimes(3);
      expect(await totals()).toMatchObject({ firstInvited: 1 });
    });

    it("counts one of two sent at the same moment", async () => {
      const ruleId = await finishedRuleId();
      let arrived = 0;
      let bothHere!: () => void;
      const together = new Promise<void>((resolve) => {
        bothHere = resolve;
      });
      sendInviteMock.mockImplementation(async () => {
        arrived += 1;
        if (arrived === 2) bothHere();
        await together;
      });
      await Promise.all([invite(ruleId), invite(ruleId, "dev@example.org")]);
      await Promise.all(pending);
      expect(pending).toHaveLength(2);
      expect(await totals()).toMatchObject({ firstInvited: 1 });
    });

    it("waits for one the mail server takes", async () => {
      vi.spyOn(logger, "error").mockImplementation(() => {});
      sendInviteMock.mockRejectedValueOnce(new Error("refused"));
      const ruleId = await finishedRuleId(["rosa@example.org"]);
      await Promise.all(pending);
      expect(await totals()).toMatchObject({ firstInvited: 0 });
      await invite(ruleId, "dev@example.org");
      expect(await totals()).toMatchObject({ firstInvited: 1 });
    });

    describe("when the owner deletes the Rule between the mail and the count", () => {
      // A Rule being deleted has no owner any more, so its title says whose it is.
      const finishedRuleToDelete = () => finishedRuleId([], network);

      it("counts it while the person waits for the PDF", async () => {
        const ruleId = await finishedRuleToDelete();
        sendCopyMock.mockReturnValue(new Promise(() => {}));
        sendInviteMock.mockImplementation(() =>
          deleteFinishedRule(prisma, { ruleId, origin: "https://x.test" }),
        );
        expect((await invite(ruleId)).status).toBe(201);
        expect(await totals()).toMatchObject({ finished: 1, firstInvited: 1 });
      });

      it("leaves the totals alone once the Rule is gone for good", async () => {
        const logged = vi.spyOn(logger, "error").mockImplementation(() => {});
        const ruleId = await finishedRuleToDelete();
        beforeCountMock.mockImplementation(async (id: string) => {
          // Until then the invitation is on its way, and the Rule stays.
          await vi.waitFor(async () =>
            expect(
              await prisma.ruleStakeholder.findUnique({ where: { id } }),
            ).toMatchObject({ sendingAt: null }),
          );
          await deleteFinishedRule(prisma, {
            ruleId,
            origin: "https://x.test",
          });
          await vi.waitFor(async () =>
            expect(
              await prisma.publishedRule.findUnique({ where: { id: ruleId } }),
            ).toBeNull(),
          );
        });
        expect((await invite(ruleId)).status).toBe(201);
        expect(await totals()).toMatchObject({ finished: 1, firstInvited: 0 });
        expect(logged).not.toHaveBeenCalled();
      });
    });
  });
});
