import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import type { Prisma } from "@prisma/client";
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
const sendCopyMock = vi.fn();
const checkServerMock = vi.fn();
const makePdfMock = vi.hoisted(() => vi.fn());

vi.mock("../../lib/server/db", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return {
    prisma: new PrismaClient({
      datasourceUrl: process.env.TEST_DATABASE_URL?.trim() || undefined,
      log: [],
    }),
  };
});

vi.mock("../../lib/logger", () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
}));

vi.mock("../../lib/server/mail", () => ({
  checkDeletedRuleMailServer: () => checkServerMock(),
  sendDeletedRuleEmail: (...args: unknown[]) => sendCopyMock(...args),
}));

vi.mock("../../lib/create/ruleExport", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/ruleExport")>()),
  buildStoredRulePdfBytes: makePdfMock,
}));

vi.mock("../../lib/server/rulePdfProcess", async () => {
  const { makeRulePdf } = await import("../../lib/server/rulePdf");
  return { makeRulePdfInOwnProcess: makeRulePdf };
});

import { logger } from "../../lib/logger";
import { prisma } from "../../lib/server/db";
import {
  sendDueDeletedRuleCopies,
  startDeletedRuleCopies,
} from "../../lib/server/deletedRuleCopies";
import {
  DELETED_RULE_MAILS_PER_HOUR,
  sendDeletedRuleCopies,
} from "../../lib/server/deletedRuleSender";
import { countInLease, endLease, holdLease } from "../../lib/server/jobLease";
import type { MailStep } from "../../lib/server/mailFailure";
import { PDF_LIMITS } from "../../lib/server/onePdfAtATime";
import { pruneExpiredRecords } from "../../lib/server/pruneExpiredRecords";
import { holdPdfLock, untilPdfLockIsWaitedFor } from "../utils/pdfLock";
import { rolledBack } from "../utils/rolledBack";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const LEASE = "deletedRuleCopies";

type Mail = { to: string; onStep?: (_step: MailStep) => void };

const mailError = (message: string, over: object) =>
  Object.assign(new Error(message), over);
const isDown = () =>
  mailError("connect ECONNREFUSED", { code: "ESOCKET", syscall: "connect" });
const isRefused = () =>
  mailError("no such user", {
    code: "EENVELOPE",
    command: "RCPT TO",
    responseCode: 550,
    response: "550 5.1.1 no such user",
  });
const isTooLarge = () =>
  mailError("Message size larger than allowed", {
    code: "EMESSAGE",
    command: "MAIL FROM",
  });
const isTooLargeAfterAll = () =>
  mailError("Message failed", { code: "EMESSAGE", responseCode: 552 });
const wentSilent = () => mailError("Timeout", { code: "ETIMEDOUT" });

/**
 * Which PDFs go out, in which order and how many, when a run cannot do
 * everything. Empties the Rules that are being deleted, their PDFs and the
 * leases. Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Mailing PDFs on Postgres", () => {
  let run: string;
  let minute: number;

  const empty = () =>
    onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
      await tx.deletedRuleCopy.deleteMany();
      await tx.publishedRule.deleteMany({
        where: { deletingSince: { not: null } },
      });
      await tx.jobLease.deleteMany();
    });

  const address = (name: string) => `${name}-${run}@example.org`;
  const names = (addresses: string[]) =>
    addresses.map((to) => to.slice(0, -`-${run}@example.org`.length));

  /** A Rule whose owner deleted it. Each one a minute after the one before. */
  async function deletedRule(
    people: string[],
    {
      pdf = true,
      person = {},
    }: {
      pdf?: boolean;
      person?: Partial<Prisma.RuleStakeholderUncheckedCreateWithoutRuleInput>;
    } = {},
  ): Promise<string> {
    minute += 1;
    const at = new Date(Date.now() - DAY_MS / 2 + minute * 60_000);
    const { id } = await prisma.publishedRule.create({
      data: {
        title: `Fern Hall ${run}`,
        document: { sections: [] },
        deletingSince: at,
      },
    });
    await prisma.deletedRuleCopy.create({
      data: {
        ruleId: id,
        title: `Fern Hall ${run}`,
        filename: "fern-hall.pdf",
        pdf: pdf ? new Uint8Array([1]) : null,
        expiresAt: at,
      },
    });
    // One by one, because people are mailed in the order of their ids.
    for (const name of people) {
      await prisma.ruleStakeholder.create({
        data: { ruleId: id, email: address(name), ...person },
      });
    }
    return id;
  }

  const crowd = (name: string, count: number) =>
    Array.from({ length: count }, (_, index) => `${name}${index + 1}`);
  const mailed = () =>
    names(sendCopyMock.mock.calls.map(([mail]) => (mail as Mail).to));
  const waiting = async (ruleId: string) =>
    names(
      (
        await prisma.ruleStakeholder.findMany({
          where: { ruleId },
          orderBy: { id: "asc" },
        })
      ).map((row) => row.email),
    );
  const isGone = async (id: string) =>
    (await prisma.publishedRule.count({ where: { id } })) === 0;
  /** The mail server's answer by the name in the address. */
  const mailServer = (answer: (_name: string, _mail: Mail) => void) =>
    sendCopyMock.mockImplementation(async (mail: Mail) =>
      answer(names([mail.to])[0]!, mail),
    );
  const until = (check: () => void | Promise<void>) =>
    vi.waitFor(check, { timeout: 5_000, interval: 20 });

  function later(ms: number) {
    const now = Date.now() + ms;
    vi.useFakeTimers({ toFake: ["Date"], now });
    // The line above does nothing once the clock is a fake one.
    vi.setSystemTime(now);
  }

  /** The one line of the last run, and how loud it was. */
  function report() {
    const lines = (["error", "warn"] as const).flatMap((level) =>
      vi
        .mocked(logger[level])
        .mock.calls.filter(([line]) => typeof line === "string")
        .map(([line]) => ({ level, ...JSON.parse(line as string) })),
    );
    expect(lines.length).toBeLessThanOrEqual(1);
    return lines[0] ?? null;
  }

  async function job() {
    vi.mocked(logger.error).mockClear();
    vi.mocked(logger.warn).mockClear();
    return sendDueDeletedRuleCopies(prisma);
  }

  beforeAll(empty);

  beforeEach(() => {
    vi.stubEnv("SESSION_SECRET", "test-pepper-16chars");
    run = randomUUID().slice(0, 8);
    minute = 0;
    sendCopyMock.mockReset().mockResolvedValue(undefined);
    checkServerMock.mockReset().mockResolvedValue(undefined);
    makePdfMock.mockReset().mockResolvedValue(new Uint8Array([1]));
    vi.mocked(logger.error).mockClear();
    vi.mocked(logger.warn).mockClear();
  });

  afterEach(async () => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    await empty();
  });

  afterAll(() => prisma.$disconnect());

  describe("one run at a time", () => {
    const hold = (holder: string, ms = 60_000) =>
      holdLease(prisma, { name: LEASE, holder, ms });
    const isOver = () =>
      prisma.jobLease.update({
        where: { name: LEASE },
        data: { endsAt: new Date(0) },
      });

    it("gives the lease to one of many that ask at once", async () => {
      const held = await Promise.all(
        crowd("holder", 5).map((holder) => hold(holder)),
      );
      expect(held.filter(Boolean)).toHaveLength(1);
    });

    it("keeps the lease for its holder until it ends", async () => {
      expect(await hold("app")).toEqual({ doneThisHour: 0 });
      expect(await hold("job")).toBeNull();
      expect(await hold("app")).toEqual({ doneThisHour: 0 });
      await endLease(prisma, LEASE, "job");
      expect(await hold("job")).toBeNull();

      await isOver();
      expect(await hold("job")).toEqual({ doneThisHour: 0 });
      expect(await hold("app")).toBeNull();
    });

    it("is free from the moment it ends", async () => {
      for (let round = 0; round < 40; round += 1) {
        // One transaction is one moment on the database's clock.
        const held = await prisma.$transaction(async (tx) => {
          await holdLease(tx, { name: LEASE, holder: "app", ms: 60_000 });
          await endLease(tx, LEASE, "app");
          return holdLease(tx, { name: LEASE, holder: "job", ms: 60_000 });
        });
        expect(held).toEqual({ doneThisHour: 0 });
        await endLease(prisma, LEASE, "job");
        await isOver();
      }
    });

    it("counts for whoever comes next, and only in this hour", async () => {
      await hold("app");
      await countInLease(prisma, LEASE, "app");
      await countInLease(prisma, LEASE, "app");
      await countInLease(prisma, LEASE, "job");
      await endLease(prisma, LEASE, "app");
      const held = await hold("job");
      // Two, unless a new hour has just begun.
      expect([0, 2]).toContain(held?.doneThisHour);

      await prisma.jobLease.update({
        where: { name: LEASE },
        data: { hour: new Date(Date.now() - 2 * HOUR_MS) },
      });
      expect(await hold("job")).toEqual({ doneThisHour: 0 });
      await countInLease(prisma, LEASE, "job");
      expect(await hold("job")).toEqual({ doneThisHour: 1 });
    });

    it("mails nobody while another run goes on", async () => {
      const id = await deletedRule(["sam"]);
      await hold("another run");
      expect(await job()).toMatchObject({ stopped: "anotherRun", sent: 0 });
      expect(await waiting(id)).toEqual(["sam"]);
      expect(sendCopyMock).not.toHaveBeenCalled();
    });

    it("mails nobody twice when the app and the job start at once", async () => {
      const people = crowd("person", 8);
      const id = await deletedRule(people);
      const runs = await Promise.all([
        sendDeletedRuleCopies(prisma, { ruleIds: [id] }),
        sendDueDeletedRuleCopies(prisma),
      ]);
      expect(runs.map((each) => each.stopped)).toContain("anotherRun");
      expect(mailed()).toEqual(people);
    });

    it("stops before the next mail when another run took over", async () => {
      const id = await deletedRule(["sam", "ida"]);
      sendCopyMock.mockImplementationOnce(async () => {
        await isOver();
        await hold("another run");
      });
      expect(await job()).toMatchObject({ stopped: "leaseLost", sent: 1 });
      expect(await waiting(id)).toEqual(["ida"]);
      // The other run still has it.
      expect(await hold("third")).toBeNull();
    });

    describe("while another process makes a PDF", () => {
      const { waitMs } = PDF_LIMITS;
      let other: Awaited<ReturnType<typeof holdPdfLock>>;
      const tried = (ruleId: string) =>
        prisma.deletedRuleCopy.findUnique({
          where: { ruleId },
          select: { pdfTries: true, pdfTryAt: true },
        });
      const notTried = { pdfTries: 0, pdfTryAt: null };

      beforeEach(async () => {
        other = await holdPdfLock(prisma);
      });

      afterEach(async () => {
        PDF_LIMITS.waitMs = waitMs;
        await other.release();
      });

      it("waits its turn and holds nothing meanwhile", async () => {
        const id = await deletedRule(["sam"], { pdf: false });
        const sending = job();
        await untilPdfLockIsWaitedFor(prisma);
        expect(await tried(id)).toEqual(notTried);
        expect(makePdfMock).not.toHaveBeenCalled();

        await other.release();
        expect(await sending).toMatchObject({ pdfsMade: 1, sent: 1 });
        expect(await isGone(id)).toBe(true);
      });

      it("leaves the PDFs for the next run after too long a wait", async () => {
        PDF_LIMITS.waitMs = 300;
        const id = await deletedRule(["sam"], { pdf: false });
        await deletedRule(["ida"]);
        const also = await deletedRule(["bo"], { pdf: false });
        expect(await job()).toMatchObject({
          pdfsMade: 0,
          pdfsFailed: 0,
          sent: 1,
          stopped: null,
        });
        expect(mailed()).toEqual(["ida"]);
        expect(await tried(id)).toEqual(notTried);
        expect(await tried(also)).toEqual(notTried);

        await other.release();
        expect(await job()).toMatchObject({ pdfsMade: 2, sent: 2 });
        expect(mailed()).toEqual(["ida", "sam", "bo"]);
      });

      it("makes none when another run took over meanwhile", async () => {
        const id = await deletedRule(["sam"], { pdf: false });
        const sending = job();
        await untilPdfLockIsWaitedFor(prisma);
        await isOver();
        await hold("another run");

        await other.release();
        expect(await sending).toMatchObject({ stopped: "leaseLost" });
        expect(makePdfMock).not.toHaveBeenCalled();
        expect(await tried(id)).toEqual(notTried);
      });

      it("makes none when its time is over by then", async () => {
        const id = await deletedRule(["sam"], { pdf: false });
        const ms = 1_000;
        const sending = sendDeletedRuleCopies(prisma, { limits: { ms } });
        await untilPdfLockIsWaitedFor(prisma);
        await new Promise((resolve) => setTimeout(resolve, ms));

        await other.release();
        expect(await sending).toMatchObject({ stopped: "limit" });
        expect(makePdfMock).not.toHaveBeenCalled();
        expect(await tried(id)).toEqual(notTried);
      });
    });

    it("goes on where a run was killed, and leaves its last mail for an hour", async () => {
      const id = await deletedRule(["sam", "ida", "bo"]);
      sendCopyMock.mockImplementation(({ to }: Mail) =>
        to === address("ida") ? new Promise(() => {}) : Promise.resolve(),
      );
      void sendDeletedRuleCopies(prisma);
      await until(() => expect(mailed()).toEqual(["sam", "ida"]));
      await isOver();

      sendCopyMock.mockReset().mockResolvedValue(undefined);
      await job();
      expect(mailed()).toEqual(["bo"]);
      expect(await waiting(id)).toEqual(["ida"]);

      later(HOUR_MS);
      await job();
      expect(mailed()).toEqual(["bo", "ida"]);
      expect(await isGone(id)).toBe(true);
    });
  });

  describe("limits", () => {
    it("shares the mails of an hour between runs", async () => {
      const id = await deletedRule(crowd("person", 5));
      const limits = { mailsPerHour: 3 };
      const first = await sendDeletedRuleCopies(prisma, {
        ruleIds: [id],
        limits,
      });
      expect(first).toMatchObject({ sent: 3, stopped: "limit" });
      expect(await sendDeletedRuleCopies(prisma, { limits })).toMatchObject({
        sent: 0,
        stopped: "limit",
      });

      await prisma.jobLease.update({
        where: { name: LEASE },
        data: { hour: new Date(Date.now() - 2 * HOUR_MS) },
      });
      expect(await sendDeletedRuleCopies(prisma, { limits })).toMatchObject({
        sent: 2,
        stopped: null,
      });
      expect(mailed()).toEqual(crowd("person", 5));
    });

    it("sends 200 an hour and no more", async () => {
      await deletedRule(["sam"]);
      await holdLease(prisma, { name: LEASE, holder: "app", ms: 1 });
      await prisma.$executeRaw`
        UPDATE "JobLease" SET "hour" = date_trunc('hour', now(), 'UTC'),
          "done" = ${DELETED_RULE_MAILS_PER_HOUR}, "endsAt" = now()`;
      expect(DELETED_RULE_MAILS_PER_HOUR).toBe(200);
      expect(await job()).toMatchObject({ sent: 0, stopped: "limit" });
    });

    it("counts failed mails as well", async () => {
      await deletedRule(crowd("person", 5));
      sendCopyMock.mockRejectedValue(isRefused());
      expect(
        await sendDeletedRuleCopies(prisma, { limits: { mailsPerHour: 2 } }),
      ).toMatchObject({ failed: 2, stopped: "limit" });
    });

    it("starts nothing once its time is over", async () => {
      const id = await deletedRule(["sam"], { pdf: false });
      expect(
        await sendDeletedRuleCopies(prisma, { limits: { ms: 0 } }),
      ).toMatchObject({ sent: 0, pdfsMade: 0, stopped: "limit" });
      expect(makePdfMock).not.toHaveBeenCalled();
      expect(await waiting(id)).toEqual(["sam"]);
    });

    it("makes three PDFs in the app and leaves the rest to the job", async () => {
      const ids: string[] = [];
      for (const name of crowd("person", 5)) {
        ids.push(await deletedRule([name], { pdf: false }));
      }
      startDeletedRuleCopies(prisma, ids, "https://x.test");
      await until(async () => {
        expect(mailed()).toEqual(crowd("person", 3));
        expect(
          (globalThis as { deletedRuleCopies?: { running: boolean } })
            .deletedRuleCopies?.running,
        ).toBe(false);
      });
      expect(makePdfMock).toHaveBeenCalledTimes(3);
      expect(await waiting(ids[3]!)).toEqual(["person4"]);

      expect(await job()).toMatchObject({ pdfsMade: 2, sent: 2 });
      expect(mailed()).toEqual(crowd("person", 5));
    });

    it("reads a PDF once for all people of a Rule", async () => {
      await deletedRule(crowd("person", 60));
      let reads = 0;
      const counted = prisma.$extends({
        query: {
          deletedRuleCopy: {
            findUnique({ args, query }) {
              if (args.select?.pdf) reads += 1;
              return query(args);
            },
          },
        },
      });
      await sendDeletedRuleCopies(counted as unknown as typeof prisma);
      expect(mailed()).toHaveLength(60);
      expect(reads).toBe(1);
    });
  });

  describe("who comes first", () => {
    it("takes the Rule that waits longest first", async () => {
      await deletedRule(["sam", "ida"]);
      await deletedRule(["bo"]);
      await job();
      expect(mailed()).toEqual(["sam", "ida", "bo"]);
    });

    it("takes people nobody tried before those who failed before", async () => {
      await deletedRule(["refused1", "refused2"]);
      mailServer((name) => {
        if (name.startsWith("refused")) throw isRefused();
      });
      await job();
      await deletedRule(["sam"]);
      sendCopyMock.mockClear();
      later(HOUR_MS);
      await job();
      expect(mailed()).toEqual(["sam", "refused1", "refused2"]);
    });

    it.each([
      ["refuses its size before it is sent", isTooLarge],
      ["refuses it once it has all of it", isTooLargeAfterAll],
    ])("passes a Rule by when the mail server %s", async (_name, error) => {
      const large = await deletedRule(crowd("large", 100));
      const healthy = await deletedRule(["sam", "ida"]);
      mailServer((name, { onStep }) => {
        if (!name.startsWith("large")) return;
        if (error === isTooLargeAfterAll) onStep?.("handedOver");
        throw error();
      });

      expect(await job()).toMatchObject({
        sent: 2,
        failed: 3,
        stopped: null,
      });
      expect(mailed()).toEqual([...crowd("large", 3), "sam", "ida"]);
      expect(await isGone(healthy)).toBe(true);
      expect(await waiting(large)).toHaveLength(100);
    });

    it("ends the run when three Rules in a row fail", async () => {
      for (const name of ["one", "two", "three"]) {
        await deletedRule(crowd(name, 4));
      }
      const last = await deletedRule(["sam"]);
      sendCopyMock.mockRejectedValue(isTooLarge());
      expect(await job()).toMatchObject({
        failed: 9,
        stopped: "mailFailing",
        needsAttention: true,
      });
      expect(await waiting(last)).toEqual(["sam"]);
    });

    it("gets to the repeats once three such Rules have tried everyone", async () => {
      const again = await deletedRule(["again"], {
        person: { copyTries: 1, copyTryAt: new Date(Date.now() - HOUR_MS) },
      });
      for (const name of ["one", "two", "three"]) {
        await deletedRule(crowd(name, 7));
      }
      mailServer((name) => {
        if (name !== "again") throw isTooLarge();
      });
      for (const failed of [9, 9, 3]) {
        expect(await job()).toMatchObject({ failed, stopped: "mailFailing" });
      }
      expect(await waiting(again)).toEqual(["again"]);
      expect(await job()).toMatchObject({ sent: 1, failed: 0, stopped: null });
      expect(await isGone(again)).toBe(true);
    });

    it("goes on when a mail in between arrives", async () => {
      for (const name of ["bad1", "bad2", "good", "bad3", "bad4", "last"]) {
        await deletedRule([name]);
      }
      mailServer((name) => {
        if (name.startsWith("bad")) throw isTooLarge();
      });
      expect(await job()).toMatchObject({ sent: 2, failed: 4, stopped: null });
    });

    it("goes on past any number of refused addresses", async () => {
      for (const name of ["one", "two", "three", "four"]) {
        await deletedRule(crowd(name, 4));
      }
      const last = await deletedRule(["sam"]);
      mailServer((name) => {
        if (name !== "sam") throw isRefused();
      });
      expect(await job()).toMatchObject({ sent: 1, failed: 16, stopped: null });
      expect(await isGone(last)).toBe(true);
    });

    it("goes on past a PDF that cannot be made", async () => {
      const bad = await deletedRule(["ida"], { pdf: false });
      const good = await deletedRule(["sam"], { pdf: false });
      makePdfMock.mockRejectedValueOnce(new Error("no PDF"));
      expect(await job()).toMatchObject({
        sent: 1,
        pdfsMade: 1,
        pdfsFailed: 1,
      });
      expect(await isGone(good)).toBe(true);
      expect(await waiting(bad)).toEqual(["ida"]);
    });

    it("stops at the second lost connection and writes no try down", async () => {
      const id = await deletedRule(["sam", "ida"]);
      sendCopyMock.mockRejectedValue(isDown());
      expect(await job()).toMatchObject({
        failed: 2,
        stopped: "mailDown",
        needsAttention: true,
      });
      expect(mailed()).toEqual(["sam", "sam"]);
      expect(
        await prisma.ruleStakeholder.count({
          where: { ruleId: id, copyTries: 0, copyTryAt: null },
        }),
      ).toBe(2);
    });
  });

  describe("the check of the mail server", () => {
    it("comes once more after a lost connection, and everyone gets one mail", async () => {
      const id = await deletedRule(["sam", "ida", "bo"]);
      sendCopyMock.mockResolvedValueOnce(undefined);
      sendCopyMock.mockRejectedValueOnce(isDown());
      expect(await job()).toMatchObject({
        sent: 3,
        failed: 1,
        stopped: null,
        needsAttention: false,
      });
      expect(mailed()).toEqual(["sam", "ida", "ida", "bo"]);
      expect(checkServerMock).toHaveBeenCalledTimes(2);
      expect(await isGone(id)).toBe(true);
      expect(await prisma.jobLease.findFirst()).toMatchObject({ done: 4 });
      expect(logger.error).not.toHaveBeenCalled();
      expect(vi.mocked(logger.warn).mock.calls).toEqual([
        [expect.objectContaining({ ruleId: id, failure: "down" })],
        [expect.objectContaining({ message: "The mail server answers again" })],
      ]);
    });

    it("does not come a third time in the same run", async () => {
      const first = await deletedRule(["sam"]);
      const next = await deletedRule(["ida", "bo"]);
      sendCopyMock
        .mockRejectedValueOnce(isDown())
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(isDown());
      expect(await job()).toMatchObject({
        sent: 1,
        failed: 2,
        stopped: "mailDown",
        needsAttention: true,
      });
      expect(checkServerMock).toHaveBeenCalledTimes(2);
      expect(await isGone(first)).toBe(true);
      expect(await waiting(next)).toEqual(["ida", "bo"]);

      expect(await job()).toMatchObject({ sent: 2, stopped: null });
      expect(mailed()).toEqual(["sam", "sam", "ida", "ida", "bo"]);
    });

    it("comes once, before the first mail and after the PDF", async () => {
      await deletedRule(["sam", "ida"], { pdf: false });
      await deletedRule(["bo"], { pdf: false });
      expect(await job()).toMatchObject({ sent: 3, stopped: null });
      expect(checkServerMock).toHaveBeenCalledTimes(1);
      const [checked] = checkServerMock.mock.invocationCallOrder;
      expect(checked).toBeGreaterThan(makePdfMock.mock.invocationCallOrder[0]!);
      expect(checked).toBeLessThan(sendCopyMock.mock.invocationCallOrder[0]!);
    });

    it.each([
      ["nobody waits", async () => {}],
      [
        "a PDF cannot be made",
        async () => {
          makePdfMock.mockRejectedValue(new Error("cannot be made"));
          await deletedRule(["sam"], { pdf: false });
        },
      ],
      [
        "everyone was tried a moment ago",
        async () => {
          const copyTryAt = new Date(Date.now() + HOUR_MS);
          await deletedRule(["sam"], { person: { copyTries: 1, copyTryAt } });
        },
      ],
      [
        "the mails of this hour are used up",
        async () => {
          await deletedRule(["sam"]);
          await prisma.jobLease.create({
            data: {
              name: LEASE,
              holder: "app",
              endsAt: new Date(0),
              hour: new Date(Math.floor(Date.now() / HOUR_MS) * HOUR_MS),
              done: DELETED_RULE_MAILS_PER_HOUR,
            },
          });
        },
      ],
    ])("does not come when %s", async (_name, prepare) => {
      await prepare();
      await job();
      expect(sendCopyMock).not.toHaveBeenCalled();
      expect(checkServerMock).not.toHaveBeenCalled();
    });

    it("costs nobody a try when it fails, and the PDFs are still made", async () => {
      checkServerMock.mockRejectedValue(isDown());
      const ids = [
        await deletedRule(["sam", "ida"], { pdf: false }),
        await deletedRule(["bo"]),
        await deletedRule(["kim"], { pdf: false }),
      ];
      expect(await job()).toMatchObject({
        sent: 0,
        failed: 0,
        pdfsMade: 2,
        stopped: "mailDown",
        needsAttention: true,
      });
      expect(checkServerMock).toHaveBeenCalledTimes(1);
      expect(sendCopyMock).not.toHaveBeenCalled();
      expect(report()).toMatchObject({ level: "error", stopped: "mailDown" });
      expect(
        await prisma.ruleStakeholder.count({
          where: { ruleId: { in: ids }, copyTries: 0, copyTryAt: null },
        }),
      ).toBe(4);
      expect(await prisma.jobLease.findFirst()).toMatchObject({ done: 0 });

      checkServerMock.mockResolvedValue(undefined);
      expect(await job()).toMatchObject({ sent: 4, stopped: null });
    });

    it.each([
      ["first", 0],
      ["second", 1],
    ])(
      "sends nothing when another run took over during the %s one",
      async (_name, lost) => {
        const id = await deletedRule(["sam"]);
        if (lost) {
          sendCopyMock.mockRejectedValueOnce(isDown());
          checkServerMock.mockResolvedValueOnce(undefined);
        }
        checkServerMock.mockImplementationOnce(async () => {
          await prisma.jobLease.update({
            where: { name: LEASE },
            data: { holder: "another run" },
          });
        });
        expect(await job()).toMatchObject({ stopped: "leaseLost", sent: 0 });
        expect(mailed()).toHaveLength(lost);
        expect(await waiting(id)).toEqual(["sam"]);
      },
    );

    it("goes on with the PDFs once a mail found the server down", async () => {
      await deletedRule(["sam"]);
      const next = await deletedRule(["ida"], { pdf: false });
      sendCopyMock.mockRejectedValue(isDown());
      checkServerMock
        .mockResolvedValueOnce(undefined)
        .mockRejectedValueOnce(isDown());
      expect(await job()).toMatchObject({
        failed: 1,
        pdfsMade: 1,
        stopped: "mailDown",
      });
      expect(mailed()).toEqual(["sam"]);
      expect(await waiting(next)).toEqual(["ida"]);
    });
  });

  describe("an address that is refused", () => {
    const refusedSince = async (ruleId: string) =>
      (await prisma.ruleStakeholder.findFirst({ where: { ruleId } }))
        ?.copyRefusedSince ?? null;
    const daily = async (days: number) => {
      for (let day = 0; day < days; day += 1) {
        later(DAY_MS);
        await job();
      }
    };

    it("is given up after 30 days, and the Rule goes", async () => {
      const id = await deletedRule(["gone"]);
      sendCopyMock.mockRejectedValue(isRefused());
      await job();
      await daily(29);
      expect(await waiting(id)).toEqual(["gone"]);
      later(DAY_MS);
      expect(await job()).toMatchObject({ gaveUp: 1, gaveUpRuleIds: [id] });
      expect(await isGone(id)).toBe(true);
      expect(report()).toMatchObject({ level: "warn", gaveUpRuleIds: [id] });
    });

    it("is not given up while mail is only down", async () => {
      const id = await deletedRule(["gone"]);
      sendCopyMock.mockRejectedValue(isRefused());
      await job();
      sendCopyMock.mockRejectedValue(isDown());
      await daily(40);
      expect(await waiting(id)).toEqual(["gone"]);

      sendCopyMock.mockResolvedValue(undefined);
      await daily(1);
      expect(mailed().at(-1)).toBe("gone");
      expect(await isGone(id)).toBe(true);
    });

    it("starts its 30 days again once the server took it", async () => {
      const id = await deletedRule(["gone"]);
      sendCopyMock.mockRejectedValue(isRefused());
      await job();
      expect(await refusedSince(id)).toBeInstanceOf(Date);
      mailServer((_name, { onStep }) => {
        onStep?.("handedOver");
        throw isTooLargeAfterAll();
      });
      await daily(1);
      expect(await refusedSince(id)).toBeNull();
    });

    it("leaves nothing of a PDF that reached nobody after the next daily run", async () => {
      const id = await deletedRule(["gone"], {
        person: {
          copyTries: 30,
          copyTryAt: new Date(),
          copyRefusedSince: new Date(Date.now() - 30 * DAY_MS),
        },
      });
      sendCopyMock.mockRejectedValue(isRefused());
      await job();
      expect(await isGone(id)).toBe(true);
      vi.stubEnv("UPLOAD_ROOT", tmpdir());
      await rolledBack(prisma, async (db) => {
        await pruneExpiredRecords(db, new Date(), {
          deleteUploadFiles: async () => [],
        });
        expect(await db.deletedRuleCopy.count({ where: { ruleId: id } })).toBe(
          0,
        );
      });
    });
  });

  describe("a mail that may have arrived", () => {
    it("keeps the PDF for its link and is tried again days later", async () => {
      const id = await deletedRule(["sam"]);
      mailServer((_name, { onStep }) => {
        onStep?.("handedOver");
        throw wentSilent();
      });
      await job();
      const triedOn = [0];
      for (let day = 1; day <= 30; day += 1) {
        later(DAY_MS);
        await job();
        if (mailed().length > triedOn.length) triedOn.push(day);
      }
      expect(triedOn).toEqual([0, 1, 3, 7, 14, 21, 28]);
      expect(await waiting(id)).toEqual(["sam"]);
      const copy = await prisma.deletedRuleCopy.findUniqueOrThrow({
        where: { ruleId: id },
      });
      expect(copy.expiresAt.getTime()).toBeGreaterThan(
        Date.now() + 27 * DAY_MS,
      );
    });
  });

  describe("the report", () => {
    it("says nothing when nobody waits", async () => {
      await deletedRule(["sam"]);
      expect(await job()).toMatchObject({ needsAttention: false });
      expect(report()).toBeNull();
    });

    it("names each kind with ids, and no address or name", async () => {
      const refused = await deletedRule(["refused"]);
      const large = await deletedRule(["large"]);
      const silent = await deletedRule(["silent"]);
      const noPdf = await deletedRule(["nopdf1", "nopdf2"], { pdf: false });
      makePdfMock.mockRejectedValue(new Error("no PDF"));
      mailServer((name, { onStep }) => {
        if (name === "refused") throw isRefused();
        if (name === "large") throw isTooLarge();
        onStep?.("handedOver");
        throw wentSilent();
      });
      await job();

      const line = report();
      expect(line).toMatchObject({
        level: "warn",
        waitingRules: 4,
        waitingPeople: 5,
        oldest: expect.any(String),
        kinds: {
          refused: { rules: 1, people: 1, ruleIds: [refused] },
          mailFailing: { rules: 1, people: 1, ruleIds: [large] },
          unanswered: { rules: 1, people: 1, ruleIds: [silent] },
          pdfFailing: { rules: 1, people: 2, ruleIds: [noPdf] },
        },
      });
      expect(JSON.stringify(line)).not.toMatch(/example\.org|Fern Hall/);
    });

    it("asks for a look once a PDF failed twice", async () => {
      await deletedRule(["sam"], { pdf: false });
      makePdfMock.mockRejectedValue(new Error("no PDF"));
      expect(await job()).toMatchObject({ needsAttention: false });
      later(HOUR_MS);
      expect(await job()).toMatchObject({ needsAttention: true });
      expect(report()).toMatchObject({ level: "error" });
    });

    it("asks for a look once somebody waits a day, unless they are refused", async () => {
      const refused = await deletedRule(["refused"]);
      const large = await deletedRule(["large"]);
      mailServer((name) => {
        throw name === "refused" ? isRefused() : isTooLarge();
      });
      expect(await job()).toMatchObject({ needsAttention: false });
      later(DAY_MS);
      expect(await job()).toMatchObject({ needsAttention: true });

      await prisma.publishedRule.delete({ where: { id: large } });
      expect(await job()).toMatchObject({ needsAttention: false });
      expect(await waiting(refused)).toEqual(["refused"]);
    });
  });

  it("tries a PDF that fails less and less often, and never gives up", async () => {
    const id = await deletedRule(["sam"], { pdf: false });
    makePdfMock.mockRejectedValue(new Error("no PDF"));
    await job();
    const triedAt: number[] = [];
    for (let hour = 1; hour <= 4 * 24; hour += 1) {
      later(HOUR_MS);
      await job();
      if (makePdfMock.mock.calls.length > triedAt.length + 1) {
        triedAt.push(hour);
      }
    }
    expect(triedAt).toEqual([1, 3, 7, 15, 31, 55, 79]);
    expect(await waiting(id)).toEqual(["sam"]);
    expect(sendCopyMock).not.toHaveBeenCalled();
  });
});
