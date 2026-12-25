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
const sendFollowUpMock = vi.fn();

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
  let ruleIds: string[];

  async function storedRule(data: {
    userId?: string | null;
    createdAt?: Date;
    invited?: boolean;
    visibility?: "private" | "shared_by_link";
    uneditedCopy?: boolean;
  }) {
    const rule = await prisma.publishedRule.create({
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
    });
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

  beforeEach(async () => {
    const { hostname } = new URL(databaseUrl);
    if (hostname !== "127.0.0.1" && hostname !== "localhost") {
      throw new Error("TEST_DATABASE_URL must point at this machine.");
    }
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
    vi.stubEnv("SESSION_SECRET", "test-pepper-16chars");
    const suffix = randomUUID().slice(0, 8);
    owner = { id: `owner-${suffix}`, email: `owner-${suffix}@example.org` };
    ruleIds = [];
    await prisma.user.create({ data: owner });
    sendFollowUpMock.mockReset();
    sendFollowUpMock.mockResolvedValue(undefined);
  });

  afterEach(async () => {
    vi.useRealTimers();
    await prisma.publishedRule.deleteMany({ where: { id: { in: ruleIds } } });
    await prisma.user.deleteMany({ where: { id: owner.id } });
    vi.unstubAllEnvs();
  });

  afterAll(() => prisma.$disconnect());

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

    await prisma.publishedRule.update({
      where: { id: copy.id },
      data: { uneditedCopy: false },
    });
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

    await prisma.publishedRule.update({
      where: { id },
      data: { exportTokenVersion: { increment: 1 } },
    });
    expect((await open(pdfUrl)).status).toBe(401);
    expect((await open(markdownUrl)).status).toBe(401);
  });
});
