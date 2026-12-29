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
import { parseInvitePaste } from "../../lib/create/parseInviteEmails";
import { GET as DRAFT, PUT as SAVE } from "../../app/api/drafts/me/route";
import { POST as PUBLISH } from "../../app/api/rules/route";
import { POST as DUPLICATE } from "../../app/api/rules/[id]/duplicate/route";
import { DELETE as REMOVE } from "../../app/api/rules/[id]/stakeholders/[stakeholderId]/route";
import {
  GET as LIST,
  POST as INVITE,
} from "../../app/api/rules/[id]/stakeholders/route";
import { POST as RESEND } from "../../app/api/rules/[id]/stakeholders/[stakeholderId]/resend/route";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

/**
 * Limits and repeated saves against stored rows, which mocks cannot count.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Invitations on Postgres", () => {
  let owner: { id: string; email: string };
  let neighbor: { id: string; email: string };
  let network: string;
  /** Only then is there something to clear away, and a database to do it in. */
  let started = false;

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

  function saveDraft(
    stakeholderEmails: string[],
    serverDraftRevision?: string,
  ) {
    return SAVE(
      new NextRequest("https://x.test/api/drafts/me", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          payload: {
            title: "Juniper Street",
            stakeholderEmails,
            serverDraftRevision,
          },
        }),
      }),
      undefined,
    );
  }

  function invite(ruleId: string, email: string) {
    return INVITE(post(`/api/rules/${ruleId}/stakeholders`, { email }), {
      params: Promise.resolve({ id: ruleId }),
    });
  }

  function resend(ruleId: string, stakeholderId: string) {
    return RESEND(
      post(`/api/rules/${ruleId}/stakeholders/${stakeholderId}/resend`),
      { params: Promise.resolve({ id: ruleId, stakeholderId }) },
    );
  }

  /** The list Share and the Invite page read, as `{ address: status }`. */
  async function statuses(ruleId: string): Promise<Record<string, string>> {
    const res = await LIST(
      new NextRequest(`https://x.test/api/rules/${ruleId}/stakeholders`),
      { params: Promise.resolve({ id: ruleId }) },
    );
    const { stakeholders } = (await res.json()) as {
      stakeholders: { email: string; status: string }[];
    };
    return Object.fromEntries(stakeholders.map((r) => [r.email, r.status]));
  }

  /** Holds the mail to one address until the test decides how it went. */
  function holdMailTo(address: string) {
    let settle!: { sent: () => void; failed: () => void };
    const held = new Promise<void>((resolve, reject) => {
      settle = { sent: resolve, failed: () => reject(new Error("refused")) };
    });
    sendInviteMock.mockImplementation(({ to }: { to: string }) =>
      to === address ? held : Promise.resolve(),
    );
    return settle;
  }

  const mailedTo = () => sendInviteMock.mock.calls.map(([mail]) => mail.to);
  const mailedAgreement = () =>
    sendInviteMock.mock.calls.map(([mail]) => mail.agreement);

  /** The owner fills in "Your community agreed to it on…" on the Rule. */
  async function agree(ruleId: string, date: string | null, changed = false) {
    await prisma.publishedRule.update({
      where: { id: ruleId },
      data: {
        agreementRecordedAt: new Date(),
        agreementDate: date,
        agreementChanged: changed,
      },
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
    started = false;
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
    vi.stubEnv("SESSION_SECRET", "test-pepper-16chars");
    const suffix = randomUUID().slice(0, 8);
    owner = { id: `owner-${suffix}`, email: `owner-${suffix}@example.org` };
    neighbor = { id: `next-${suffix}`, email: `next-${suffix}@example.org` };
    network = `network-${suffix}`;
    await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.user.createMany({ data: [owner, neighbor] }),
    );
    started = true;
    getSessionUserMock.mockResolvedValue(owner);
    sendInviteMock.mockReset();
    sendInviteMock.mockResolvedValue(undefined);
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    if (!started) return;
    const ids = [owner.id, neighbor.id];
    await onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
      await tx.publishedRule.deleteMany({ where: { userId: { in: ids } } });
      await tx.user.deleteMany({ where: { id: { in: ids } } });
    });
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

  it("saves the Rule and mails the good addresses when one is refused", async () => {
    const res = await publish([
      "rosa@example.org",
      "<dev@example.org>",
      "kai@example.org",
    ]);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.failedEmails).toEqual(["<dev@example.org>"]);
    expect(mailedTo().sort()).toEqual(["kai@example.org", "rosa@example.org"]);
    expect(await statuses(body.rule.id)).toEqual({
      "rosa@example.org": "pending",
      "kai@example.org": "pending",
    });
  });

  it("restores 299 people and a refused address, takes the last one and invites all 300", async () => {
    const people = Array.from({ length: 299 }, (_, i) => `p${i}@example.org`);
    const refused = "<dev@example.org>";
    expect((await saveDraft([refused, ...people])).status).toBe(200);
    const restored = await DRAFT(
      new NextRequest("https://x.test/api/drafts/me"),
      undefined,
    );
    const { payload, updatedAt } = (await restored.json()).draft;
    const { stakeholderEmails } = payload;

    const { added, overLimit } = parseInvitePaste(
      "last@example.org, one-more@example.org",
      stakeholderEmails,
      300,
      owner.email,
    );
    expect(added).toEqual(["last@example.org"]);
    expect(overLimit).toEqual(["one-more@example.org"]);

    const list = [...stakeholderEmails, ...added];
    expect((await saveDraft(list, updatedAt)).status).toBe(200);
    const res = await publish(list);

    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.failedEmails).toEqual([refused]);
    expect(mailedTo().sort()).toEqual([...people, "last@example.org"].sort());
    expect(
      await prisma.ruleStakeholder.count({ where: { ruleId: body.rule.id } }),
    ).toBe(300);
  });

  it("refuses 301 people in a draft and at Finish, and does not count the owner", async () => {
    const people = Array.from({ length: 300 }, (_, i) => `p${i}@example.org`);
    const tooMany = [...people, "one-more@example.org"];
    for (const refused of [await saveDraft(tooMany), await publish(tooMany)]) {
      expect(refused.status).toBe(400);
      expect((await refused.json()).error.message).toBe(
        "You can invite up to 300 people to a Rule. Ask an organizer if your community needs more.",
      );
    }
    expect(
      await prisma.publishedRule.count({ where: { userId: owner.id } }),
    ).toBe(0);

    const withOwner = [owner.email, ...people];
    expect((await saveDraft(withOwner)).status).toBe(200);
    const res = await publish(withOwner);
    expect(res.status).toBe(200);
    expect(sendInviteMock).toHaveBeenCalledTimes(300);
    expect(mailedTo()).not.toContain(owner.email);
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

  describe("while mails are still going out", () => {
    it("tells a second Finish who is still waiting, then who was not mailed", async () => {
      const dev = holdMailTo("dev@example.org");
      const first = publish(["rosa@example.org", "dev@example.org"]);
      await vi.waitFor(() => expect(sendInviteMock).toHaveBeenCalledTimes(2));

      const second = await (
        await publish(["rosa@example.org", "dev@example.org"])
      ).json();
      expect(second.alreadySaved).toBe(true);
      await vi.waitFor(async () =>
        expect(await statuses(second.rule.id)).toEqual({
          "rosa@example.org": "pending",
          "dev@example.org": "sending",
        }),
      );

      dev.failed();
      const answered = await (await first).json();

      expect(answered.failedEmails).toEqual(["dev@example.org"]);
      expect(await statuses(second.rule.id)).toEqual({
        "rosa@example.org": "pending",
      });
      expect(mailedTo().sort()).toEqual([
        "dev@example.org",
        "rosa@example.org",
      ]);
    });

    it("saves one Rule when two presses arrive together", async () => {
      const answers = await Promise.all([publish([]), publish([])]);

      const bodies = await Promise.all(answers.map((res) => res.json()));
      expect(bodies[0].rule.id).toBe(bodies[1].rule.id);
      expect(bodies.filter((body) => body.alreadySaved)).toHaveLength(1);
      expect(
        await prisma.publishedRule.count({ where: { userId: owner.id } }),
      ).toBe(1);
    });

    it("mails nobody the owner removed before their turn", async () => {
      const waiting = Array.from({ length: 5 }, (_, i) => `p${i}@example.org`);
      let release!: () => void;
      const held = new Promise<void>((resolve) => (release = resolve));
      sendInviteMock.mockImplementation(() => held);
      const finish = publish([...waiting, "last@example.org"]);
      await vi.waitFor(() => expect(sendInviteMock).toHaveBeenCalledTimes(5));

      const last = await prisma.ruleStakeholder.findFirstOrThrow({
        where: { email: "last@example.org", rule: { userId: owner.id } },
      });
      await REMOVE(
        new NextRequest("https://x.test/api", { method: "DELETE" }),
        {
          params: Promise.resolve({
            id: last.ruleId,
            stakeholderId: last.id,
          }),
        },
      );
      release();

      expect(await (await finish).json()).not.toHaveProperty("failedEmails");
      expect(mailedTo().sort()).toEqual(waiting);
    });

    it("tells the people still waiting that the community agreed in the meantime", async () => {
      const first = Array.from({ length: 5 }, (_, i) => `p${i}@example.org`);
      let release!: () => void;
      const held = new Promise<void>((resolve) => (release = resolve));
      sendInviteMock.mockImplementation(() => held);
      const finish = publish([...first, "last@example.org"]);
      await vi.waitFor(() => expect(sendInviteMock).toHaveBeenCalledTimes(5));

      const { id } = await prisma.publishedRule.findFirstOrThrow({
        where: { userId: owner.id },
      });
      await agree(id, "25 April 2027");
      release();
      await finish;

      expect(mailedTo()[5]).toBe("last@example.org");
      expect(mailedAgreement()).toEqual([
        ...first.map(() => ({ recorded: false, date: null, changed: false })),
        { recorded: true, date: "25 April 2027", changed: false },
      ]);
    });

    it("refuses a resend until the first mail is settled", async () => {
      const rule = await storedRule();
      const rosa = holdMailTo("rosa@example.org");
      const adding = invite(rule.id, "rosa@example.org");
      await vi.waitFor(() => expect(sendInviteMock).toHaveBeenCalledTimes(1));
      const row = await prisma.ruleStakeholder.findFirstOrThrow({
        where: { ruleId: rule.id },
      });

      expect((await resend(rule.id, row.id)).status).toBe(409);
      rosa.sent();
      expect((await adding).status).toBe(201);

      expect((await resend(rule.id, row.id)).status).toBe(200);
      expect(sendInviteMock).toHaveBeenCalledTimes(2);
    });
  });

  it("keeps the first link and mails nobody twice when a lost add is sent again", async () => {
    const rule = await storedRule();
    await invite(rule.id, "rosa@example.org");
    const before = await prisma.ruleStakeholder.findFirstOrThrow({
      where: { ruleId: rule.id },
    });

    expect((await invite(rule.id, "rosa@example.org")).status).toBe(409);

    expect(
      await prisma.ruleStakeholder.findMany({ where: { ruleId: rule.id } }),
    ).toEqual([before]);
    expect(sendInviteMock).toHaveBeenCalledTimes(1);
  });

  it("mails a person once when two adds arrive together", async () => {
    const rule = await storedRule();

    const answers = await Promise.all([
      invite(rule.id, "rosa@example.org"),
      invite(rule.id, "rosa@example.org"),
    ]);

    expect(answers.map((res) => res.status).sort()).toEqual([201, 409]);
    expect(sendInviteMock).toHaveBeenCalledTimes(1);
  });

  it("stops calling a mail on its way once its server is gone, and invites again", async () => {
    const rule = await storedRule(1);
    const [abandoned] = rule.stakeholders;
    const markedAgo = (ms: number) =>
      prisma.ruleStakeholder.update({
        where: { id: abandoned!.id },
        data: { sendingAt: new Date(Date.now() - ms) },
      });

    await markedAgo(30_000);
    expect(await statuses(rule.id)).toEqual({
      "reader-0@example.org": "sending",
    });
    expect((await invite(rule.id, "reader-0@example.org")).status).toBe(409);

    await markedAgo(61_000);
    expect(await statuses(rule.id)).toEqual({
      "reader-0@example.org": "unsent",
    });
    expect((await invite(rule.id, "reader-0@example.org")).status).toBe(201);

    expect(await statuses(rule.id)).toEqual({
      "reader-0@example.org": "pending",
    });
    expect(sendInviteMock).toHaveBeenCalledTimes(1);
  });

  it("says in a second try and in a resend what is agreed by then", async () => {
    const rule = await storedRule();
    sendInviteMock.mockRejectedValueOnce(new Error("refused"));
    expect((await invite(rule.id, "rosa@example.org")).status).toBe(502);

    await agree(rule.id, null);
    expect((await invite(rule.id, "rosa@example.org")).status).toBe(201);

    await agree(rule.id, "25 April 2027", true);
    const row = await prisma.ruleStakeholder.findFirstOrThrow({
      where: { ruleId: rule.id },
    });
    expect((await resend(rule.id, row.id)).status).toBe(200);

    expect(mailedAgreement()).toEqual([
      { recorded: false, date: null, changed: false },
      { recorded: true, date: null, changed: false },
      { recorded: true, date: "25 April 2027", changed: true },
    ]);
  });

  it("keeps the earlier link when a resend could not be mailed", async () => {
    const rule = await storedRule();
    await invite(rule.id, "rosa@example.org");
    const before = await prisma.ruleStakeholder.findFirstOrThrow({
      where: { ruleId: rule.id },
    });
    sendInviteMock.mockRejectedValueOnce(new Error("refused"));

    expect((await resend(rule.id, before.id)).status).toBe(502);

    expect(
      await prisma.ruleStakeholder.findUnique({ where: { id: before.id } }),
    ).toEqual(before);
  });
});
