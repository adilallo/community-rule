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

vi.mock("../../lib/server/mail", () => ({
  sendRuleStakeholderInviteEmail: (...args: unknown[]) =>
    sendInviteMock(...args),
}));

import { prisma } from "../../lib/server/db";
import { POST as PUBLISH } from "../../app/api/rules/route";
import { POST as DUPLICATE } from "../../app/api/rules/[id]/duplicate/route";
import { POST as INVITE } from "../../app/api/rules/[id]/stakeholders/route";
import { POST as RESEND } from "../../app/api/rules/[id]/stakeholders/[stakeholderId]/resend/route";

/**
 * Limits and repeated saves against stored rows, which mocks cannot count.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Invitations on Postgres", () => {
  let owner: { id: string; email: string };
  let neighbor: { id: string; email: string };
  let network: string;

  const document = {
    zebra: { list: [1, 2.5, { b: null, a: "é" }], on: true },
    apple: "A sketch.",
  };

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

  function publish(stakeholderEmails: string[], title = "Juniper Street") {
    return PUBLISH(
      post("/api/rules", { title, summary: " ", document, stakeholderEmails }),
      undefined,
    );
  }

  function invite(ruleId: string, email: string) {
    return INVITE(post(`/api/rules/${ruleId}/stakeholders`, { email }), {
      params: Promise.resolve({ id: ruleId }),
    });
  }

  function storedRule(readers = 0, invitedAt = new Date()) {
    return prisma.publishedRule.create({
      data: {
        userId: owner.id,
        title: "Juniper Street",
        document,
        stakeholders: {
          create: Array.from({ length: readers }, (_, i) => ({
            email: `reader-${i}@example.org`,
            invitedByUserId: owner.id,
            invitedAt,
          })),
        },
      },
      include: { stakeholders: true },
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
    neighbor = { id: `next-${suffix}`, email: `next-${suffix}@example.org` };
    network = `network-${suffix}`;
    await prisma.user.createMany({ data: [owner, neighbor] });
    getSessionUserMock.mockResolvedValue(owner);
    sendInviteMock.mockReset();
    sendInviteMock.mockResolvedValue(undefined);
  });

  afterEach(async () => {
    const ids = [owner.id, neighbor.id];
    await prisma.publishedRule.deleteMany({ where: { userId: { in: ids } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
    vi.unstubAllEnvs();
  });

  afterAll(() => prisma.$disconnect());

  it("saves one Rule and mails each person once when Finish is pressed twice", async () => {
    const first = await publish(["rosa@example.org", "dev@example.org"]);
    const second = await publish(["rosa@example.org", "dev@example.org"]);

    const { rule } = await first.json();
    expect(await second.json()).toMatchObject({
      rule: { id: rule.id },
      alreadySaved: true,
    });
    expect(
      await prisma.publishedRule.count({ where: { userId: owner.id } }),
    ).toBe(1);
    expect(sendInviteMock).toHaveBeenCalledTimes(2);
  });

  it("lets two accounts on one network finish with invitations", async () => {
    const first = await publish(["rosa@example.org"]);
    getSessionUserMock.mockResolvedValue(neighbor);
    const second = await publish(["dev@example.org"]);

    expect([first.status, second.status]).toEqual([200, 200]);
    expect(sendInviteMock).toHaveBeenCalledTimes(2);
  });

  it("asks one account to wait a minute before a second Rule with invitations", async () => {
    await publish(["rosa@example.org"]);
    network = `other-${network}`;
    const refused = await publish(["dev@example.org"], "Another community");

    expect(refused.status).toBe(429);
    expect((await refused.json()).details.retryAfterMs).toBeGreaterThan(0);
    expect(
      await prisma.publishedRule.count({ where: { userId: owner.id } }),
    ).toBe(1);
    expect(sendInviteMock).toHaveBeenCalledTimes(1);
  });

  it("stores only the people whose mail left", async () => {
    sendInviteMock.mockImplementation(async ({ to }: { to: string }) => {
      if (to === "dev@example.org") throw new Error("refused");
    });

    const res = await publish(["rosa@example.org", "dev@example.org"]);

    const body = await res.json();
    expect(body.failedEmails).toEqual(["dev@example.org"]);
    const rows = await prisma.ruleStakeholder.findMany({
      where: { ruleId: body.rule.id },
    });
    expect(rows.map((row) => row.email)).toEqual(["rosa@example.org"]);
  });

  it("invites reader 300 and refuses reader 301", async () => {
    const rule = await storedRule(299, new Date("2026-01-01T00:00:00Z"));

    expect((await invite(rule.id, "three-hundred@example.org")).status).toBe(
      201,
    );
    const refused = await invite(rule.id, "one-more@example.org");

    expect(refused.status).toBe(400);
    expect((await refused.json()).error.message).toBe(
      "You can invite up to 300 people to a Rule. Ask an organizer if your community needs more.",
    );
    expect(sendInviteMock).toHaveBeenCalledTimes(1);
  });

  it("counts a resend toward the 300 invitations of the day", async () => {
    const full = await storedRule(298);
    const other = await storedRule(1, new Date("2026-01-01T00:00:00Z"));
    const reader = other.stakeholders[0]!;

    const resent = await RESEND(
      post(`/api/rules/${other.id}/stakeholders/${reader.id}/resend`),
      {
        params: Promise.resolve({ id: other.id, stakeholderId: reader.id }),
      },
    );
    expect(resent.status).toBe(200);
    expect((await invite(full.id, "last@example.org")).status).toBe(201);

    const refused = await invite(other.id, "over@example.org");
    expect(refused.status).toBe(429);
    expect((await refused.json()).error.message).toBe(
      "You can send up to 300 invitations a day. Ask an organizer if your community needs more.",
    );
  });

  it("counts duplicates toward the 20 new Rules of the day", async () => {
    const first = await (await publish([])).json();
    const duplicate = () =>
      DUPLICATE(post(`/api/rules/${first.rule.id}/duplicate`), {
        params: Promise.resolve({ id: first.rule.id }),
      });
    for (let i = 2; i <= 20; i += 1) {
      expect((await duplicate()).status).toBe(200);
    }

    expect((await duplicate()).status).toBe(429);
    const refused = await publish(["rosa@example.org"], "Another community");
    expect(refused.status).toBe(429);
    expect((await refused.json()).error.message).toBe(
      "You can start up to 20 Rules a day. Ask an organizer if your community needs more.",
    );
    expect(sendInviteMock).not.toHaveBeenCalled();
  });
});
