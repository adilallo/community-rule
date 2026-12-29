import { randomUUID } from "node:crypto";
import { PrismaClient, type Prisma } from "@prisma/client";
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
const sendFollowUpMock = vi.fn();

vi.mock("../../lib/server/db", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return {
    prisma: new PrismaClient({
      datasourceUrl: process.env.TEST_DATABASE_URL?.trim() || undefined,
      log: [],
      transactionOptions: { timeout: 20_000 },
    }),
  };
});

vi.mock("../../lib/server/session", () => ({
  getSessionUser: async () => null,
}));

vi.mock("../../lib/server/mail", () => ({
  sendRuleFollowUpEmail: (...args: unknown[]) => sendFollowUpMock(...args),
}));

import { prisma } from "../../lib/server/db";
import { sendDueRuleFollowUpEmails } from "../../lib/server/ruleFollowUp";
import { GET as EXPORT } from "../../app/api/rules/[id]/export/[format]/route";

/**
 * Who gets the follow-up mail and how often, against stored rows.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Follow-up mail on Postgres", () => {
  // The job takes every due Rule in the database. In 2001 only these are due.
  const finished = new Date("2001-03-01T12:00:00.123Z");
  const due = new Date(finished.getTime() + 48 * 60 * 60 * 1000);
  let owner: { id: string; email: string };
  let accountIds: string[];
  let ruleIds: string[];

  async function account(name: string) {
    const suffix = randomUUID().slice(0, 8);
    const user = {
      id: `${name}-${suffix}`,
      email: `${name}-${suffix}@example.org`,
    };
    accountIds.push(user.id);
    await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.user.create({ data: user }),
    );
    return user;
  }

  async function storedRule(data: {
    userId?: string | null;
    createdAt?: Date;
    invited?: boolean;
    visibility?: "private" | "shared_by_link";
    uneditedCopy?: boolean;
  }) {
    const rule = await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.publishedRule.create({
        data: {
          userId: data.userId === undefined ? owner.id : data.userId,
          title: "Juniper Street Food Share",
          document: { sections: [] },
          createdAt: data.createdAt ?? finished,
          updatedAt: finished,
          uneditedCopy: data.uneditedCopy ?? false,
          ...(data.visibility ? { visibility: data.visibility } : {}),
          ...(data.invited
            ? {
                stakeholders: {
                  create: {
                    email: "rosa@example.org",
                    invitedByUserId: owner.id,
                    invitedAt: finished,
                  },
                },
              }
            : {}),
        },
      }),
    );
    ruleIds.push(rule.id);
    return rule;
  }

  function open(url: string) {
    const { pathname } = new URL(url);
    const [, , , id, , format] = pathname.split("/");
    return EXPORT(new NextRequest(url), {
      params: Promise.resolve({ id, format }),
    });
  }

  beforeAll(async () => {
    await onThrowawayDatabase(prisma, databaseUrl, async () => {});
  });

  beforeEach(async ({ onTestFinished }) => {
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
    vi.stubEnv("RULE_FOLLOW_UP_ENABLED", "true");
    vi.stubEnv("SESSION_SECRET", "test-pepper-16chars");
    accountIds = [];
    ruleIds = [];
    owner = await account("owner");
    sendFollowUpMock.mockReset();
    sendFollowUpMock.mockResolvedValue(undefined);

    onTestFinished(() =>
      onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
        await tx.publishedRule.deleteMany({ where: { id: { in: ruleIds } } });
        await tx.user.deleteMany({ where: { id: { in: accountIds } } });
      }),
    );
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  afterAll(() => prisma.$disconnect());

  it("leaves a due Rule untouched while paused and sends it once when resumed late", async () => {
    const rule = await storedRule({});
    const stored = () =>
      prisma.publishedRule.findUniqueOrThrow({ where: { id: rule.id } });

    vi.stubEnv("RULE_FOLLOW_UP_ENABLED", undefined);
    await sendDueRuleFollowUpEmails(prisma, due);
    expect(sendFollowUpMock).not.toHaveBeenCalled();
    expect(await stored()).toEqual(rule);

    vi.stubEnv("RULE_FOLLOW_UP_ENABLED", "TRUE");
    await sendDueRuleFollowUpEmails(prisma, due);
    expect(sendFollowUpMock).not.toHaveBeenCalled();
    expect(await stored()).toEqual(rule);

    const resumed = new Date("2001-03-15T12:00:00.000Z");
    vi.stubEnv("RULE_FOLLOW_UP_ENABLED", "true");
    await sendDueRuleFollowUpEmails(prisma, resumed);
    expect(sendFollowUpMock).toHaveBeenCalledWith(
      expect.objectContaining({ to: owner.email, late: true }),
    );
    expect(await stored()).toEqual({ ...rule, followUpEmailSentAt: resumed });

    await sendDueRuleFollowUpEmails(prisma, resumed);
    expect(sendFollowUpMock).toHaveBeenCalledTimes(1);
  });

  it("writes to the owner at 48 hours, and never for a guest's Rule", async () => {
    await storedRule({ invited: true });
    await storedRule({});
    await storedRule({ userId: null });
    await storedRule({ createdAt: new Date(finished.getTime() + 1) });

    const result = await sendDueRuleFollowUpEmails(prisma, due);

    expect(result).toEqual({ sent: 2, failed: 0, skipped: 0 });
    expect(
      sendFollowUpMock.mock.calls.map(([mail]) => [mail.to, mail.invited]),
    ).toEqual(
      expect.arrayContaining([
        [owner.email, true],
        [owner.email, false],
      ]),
    );
  });

  it("tells the mail when a link is on and when it is late", async () => {
    const told = () =>
      sendFollowUpMock.mock.calls.map(([mail]) => [mail.linkOn, mail.late]);
    await storedRule({});
    await sendDueRuleFollowUpEmails(prisma, due);
    await storedRule({ visibility: "shared_by_link" });
    await sendDueRuleFollowUpEmails(
      prisma,
      new Date(finished.getTime() + 73 * 60 * 60 * 1000),
    );

    expect(told()).toEqual([
      [false, false],
      [true, true],
    ]);
  });

  it("waits with a copy until its owner has edited it", async () => {
    const copy = await storedRule({ uneditedCopy: true });
    expect(await sendDueRuleFollowUpEmails(prisma, due)).toEqual({
      sent: 0,
      failed: 0,
      skipped: 0,
    });
    expect(
      await prisma.publishedRule.findUniqueOrThrow({ where: { id: copy.id } }),
    ).toMatchObject({ followUpEmailSentAt: null });

    await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.publishedRule.update({
        where: { id: copy.id },
        data: { uneditedCopy: false },
      }),
    );
    await sendDueRuleFollowUpEmails(
      prisma,
      new Date(due.getTime() + 60 * 60 * 1000),
    );
    expect(sendFollowUpMock.mock.calls.map(([mail]) => mail.to)).toEqual([
      owner.email,
    ]);
  });

  it("sends one mail when two runs overlap and another follows", async () => {
    await storedRule({});

    await Promise.all([
      sendDueRuleFollowUpEmails(prisma, due),
      sendDueRuleFollowUpEmails(prisma, due),
    ]);
    await sendDueRuleFollowUpEmails(prisma, due);

    expect(sendFollowUpMock).toHaveBeenCalledTimes(1);
  });

  describe("when the claim itself fails", () => {
    /** The database, with `claim` in place of the claiming transaction. */
    const claimingWith = (claim: PrismaClient["$transaction"]) =>
      ({
        publishedRule: prisma.publishedRule,
        $transaction: claim,
      }) as unknown as PrismaClient;

    const lost = () => {
      throw new Error("connection lost");
    };
    const oneFailed = { sent: 0, failed: 1, skipped: 0 };

    async function expectStillMarked(id: string) {
      expect(
        await prisma.publishedRule.findUniqueOrThrow({ where: { id } }),
      ).toMatchObject({ followUpEmailSentAt: due, updatedAt: finished });
      await sendDueRuleFollowUpEmails(prisma, due);
    }

    it("leaves the mark of another run that started at the same time", async () => {
      const { id } = await storedRule({});
      const result = await sendDueRuleFollowUpEmails(
        claimingWith(async () => {
          await sendDueRuleFollowUpEmails(prisma, due);
          return lost();
        }),
        due,
      );

      expect(result).toEqual(oneFailed);
      await expectStillMarked(id);
      expect(sendFollowUpMock).toHaveBeenCalledTimes(1);
    });

    // The run cannot tell its own mark from another's: no mail rather than two.
    it("sends nothing when the mark is stored but the answer is lost", async () => {
      const { id } = await storedRule({});
      const result = await sendDueRuleFollowUpEmails(
        claimingWith(async (...claim: unknown[]) => {
          await (prisma.$transaction as (..._: unknown[]) => Promise<unknown>)(
            ...claim,
          );
          return lost();
        }),
        due,
      );

      expect(result).toEqual(oneFailed);
      await expectStillMarked(id);
      expect(sendFollowUpMock).not.toHaveBeenCalled();
    });
  });

  it("leaves the date of the last change alone when a mail fails and when it leaves", async () => {
    const { id } = await storedRule({});
    const stored = () =>
      prisma.publishedRule.findUniqueOrThrow({ where: { id } });

    sendFollowUpMock.mockRejectedValueOnce(new Error("refused"));
    await sendDueRuleFollowUpEmails(prisma, due);
    expect(await stored()).toMatchObject({
      followUpEmailSentAt: null,
      updatedAt: finished,
    });

    await sendDueRuleFollowUpEmails(prisma, due);
    expect(await stored()).toMatchObject({
      followUpEmailSentAt: due,
      updatedAt: finished,
    });
  });

  describe("while an earlier owner is being mailed", () => {
    type Later = { ruleId: string; ownerId: string; email: string };

    /** Two owners are due. `change` gets the one whose turn has not come yet. */
    async function runWith(
      change: (_later: Later) => Promise<unknown>,
      db = prisma,
    ) {
      const other = await account("other");
      const both: Later[] = [];
      for (const { id, email } of [owner, other]) {
        const rule = await storedRule({ userId: id });
        both.push({ ruleId: rule.id, ownerId: id, email });
      }
      let later!: Later;
      sendFollowUpMock.mockImplementationOnce(async ({ to }) => {
        later = both.find(({ email }) => email !== to)!;
        await change(later);
      });
      const result = await sendDueRuleFollowUpEmails(db, due);
      return {
        later,
        result,
        mails: sendFollowUpMock.mock.calls.slice(1).map(([mail]) => mail),
      };
    }

    const invite = (db: Prisma.TransactionClient, ruleId: string) =>
      db.ruleStakeholder.create({
        data: {
          ruleId,
          email: "rosa@example.org",
          invitedByUserId: owner.id,
          invitedAt: finished,
        },
      });

    it("writes to the address the next one has now", async () => {
      const email = `new-${randomUUID().slice(0, 8)}@example.org`;
      const { result, mails, later } = await runWith(({ ownerId }) =>
        onThrowawayDatabase(prisma, databaseUrl, (tx) =>
          tx.user.update({ where: { id: ownerId }, data: { email } }),
        ),
      );

      expect(result).toEqual({ sent: 2, failed: 0, skipped: 0 });
      expect(mails.map((mail) => mail.to)).toEqual([email]);
      expect(
        await prisma.publishedRule.findUniqueOrThrow({
          where: { id: later.ruleId },
        }),
      ).toMatchObject({ followUpEmailSentAt: due, updatedAt: finished });
    });

    it("counts the people the next one has invited by now", async () => {
      const { mails } = await runWith(({ ruleId }) =>
        onThrowawayDatabase(prisma, databaseUrl, (tx) => invite(tx, ruleId)),
      );
      expect(mails.map((mail) => mail.invited)).toEqual([true]);
    });

    it("reads the link and its version again", async () => {
      const { mails } = await runWith(({ ruleId }) =>
        onThrowawayDatabase(prisma, databaseUrl, (tx) =>
          tx.publishedRule.update({
            where: { id: ruleId },
            data: {
              visibility: "shared_by_link",
              exportTokenVersion: { increment: 1 },
              updatedAt: finished,
            },
          }),
        ),
      );

      expect(mails.map((mail) => mail.linkOn)).toEqual([true]);
      expect((await open(mails[0].pdfUrl)).status).toBe(200);
    });

    it.each<[string, (_later: Later) => Promise<unknown>]>([
      [
        "whose account is deleted",
        ({ ownerId }) =>
          onThrowawayDatabase(prisma, databaseUrl, (tx) =>
            tx.user.delete({ where: { id: ownerId } }),
          ),
      ],
      [
        "whose Rule is deleted",
        ({ ruleId }) =>
          onThrowawayDatabase(prisma, databaseUrl, (tx) =>
            tx.publishedRule.delete({ where: { id: ruleId } }),
          ),
      ],
      ...(
        [
          ["whose Rule has no owner any more", { userId: null }],
          ["whose Rule is marked as an unedited copy", { uneditedCopy: true }],
          ["who has the mail already", { followUpEmailSentAt: finished }],
        ] as const
      ).map(([name, data]): [string, (_later: Later) => Promise<unknown>] => [
        name,
        ({ ruleId }) =>
          onThrowawayDatabase(prisma, databaseUrl, (tx) =>
            tx.publishedRule.update({
              where: { id: ruleId },
              data: { ...data, updatedAt: finished },
            }),
          ),
      ]),
    ])("writes nothing to someone %s", async (_, change) => {
      const { result, mails } = await runWith(change);
      expect(result).toEqual({ sent: 1, failed: 0, skipped: 1 });
      expect(mails).toEqual([]);
    });

    it("leaves a Rule that was saved for the next run, with what it says then", async () => {
      const { result, mails, later } = await runWith(({ ruleId }) =>
        onThrowawayDatabase(prisma, databaseUrl, (tx) =>
          tx.publishedRule.update({
            where: { id: ruleId },
            data: { title: "Fern Hall" },
          }),
        ),
      );
      expect(result).toEqual({ sent: 1, failed: 0, skipped: 1 });
      expect(mails).toEqual([]);

      sendFollowUpMock.mockClear();
      await sendDueRuleFollowUpEmails(prisma, due);
      expect(
        sendFollowUpMock.mock.calls.map(([mail]) => [
          mail.to,
          mail.communityName,
        ]),
      ).toEqual([[later.email, "Fern Hall"]]);
    });

    it("waits for a change to the Rule that is under way", async () => {
      // Other test files can wait for this change too, so the job gets a name.
      const name = `follow-up-${randomUUID()}`;
      const url = new URL(databaseUrl);
      url.searchParams.set("application_name", name);
      const job = new PrismaClient({ datasourceUrl: url.href, log: [] });
      let changing!: Promise<unknown>;
      try {
        await onThrowawayDatabase(job, url.href, async () => {});
        const { mails } = await runWith(
          ({ ruleId }) =>
            new Promise<void>((isUnderWay, isBroken) => {
              changing = onThrowawayDatabase(
                prisma,
                databaseUrl,
                async (tx) => {
                  await tx.$queryRaw`
                    SELECT "id" FROM "PublishedRule"
                    WHERE "id" = ${ruleId} FOR UPDATE`;
                  await invite(tx, ruleId);
                  isUnderWay();
                  await vi.waitFor(async () => {
                    const [row] = await prisma.$queryRaw<{ waiting: bigint }[]>`
                      SELECT count(*) AS waiting FROM pg_stat_activity
                      WHERE "application_name" = ${name}
                        AND "wait_event_type" = 'Lock'`;
                    expect(Number(row!.waiting), "job waiting").toBe(1);
                  }, 15_000);
                },
              );
              changing.catch(isBroken);
            }),
          job,
        );
        await changing;
        expect(mails.map((mail) => mail.invited)).toEqual([true]);
      } finally {
        await job.$disconnect();
      }
    });
  });

  it("mails links that open logged out until they expire or are turned off", async () => {
    const { id } = await storedRule({});
    await sendDueRuleFollowUpEmails(prisma, due);
    const { pdfUrl, markdownUrl } = sendFollowUpMock.mock.calls[0]?.[0] ?? {};

    expect((await open(pdfUrl)).status).toBe(200);
    expect((await open(markdownUrl)).status).toBe(200);

    vi.useFakeTimers({
      toFake: ["Date"],
      now: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });
    expect((await open(pdfUrl)).status).toBe(401);
    vi.useRealTimers();

    await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.publishedRule.update({
        where: { id },
        data: { exportTokenVersion: { increment: 1 } },
      }),
    );
    expect((await open(pdfUrl)).status).toBe(401);
    expect((await open(markdownUrl)).status).toBe(401);
  });
});
