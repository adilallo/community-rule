import { randomUUID } from "node:crypto";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import type { Prisma, PrismaClient } from "@prisma/client";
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
const sendCopyMock = vi.fn();
const exportFault = vi.hoisted(() => ({ title: null as string | null }));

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
  getSession: async () => {
    const user = await getSessionUserMock();
    return user ? { kind: "login", user } : null;
  },
  clearSessionCookie: async () => {},
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined, set: () => {} }),
}));

vi.mock("../../lib/logger", () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
}));

vi.mock("../../lib/server/mail", () => ({
  sendDeletedRuleEmail: (...args: unknown[]) => sendCopyMock(...args),
  sendRuleStakeholderInviteEmail: async () => {},
  sendRuleFollowUpEmail: async () => {},
}));

vi.mock("../../lib/create/ruleExport", async (importOriginal) => {
  const real =
    await importOriginal<typeof import("../../lib/create/ruleExport")>();
  return {
    ...real,
    buildStoredRulePdfBytes: (
      ...args: Parameters<typeof real.buildStoredRulePdfBytes>
    ) => {
      if (args[0].title === exportFault.title) throw new Error("no PDF");
      return real.buildStoredRulePdfBytes(...args);
    },
  };
});

import { prisma } from "../../lib/server/db";
import { deleteAccount } from "../../lib/server/accountDeletion";
import { sendDueDeletedRuleCopies } from "../../lib/server/deletedRuleCopies";
import {
  listListedPublishedRules,
  listProfileRulesForUser,
} from "../../lib/server/publishedRules";
import { claimGuestRulesByHashes } from "../../lib/server/guestRuleClaim";
import { pruneExpiredRecords } from "../../lib/server/pruneExpiredRecords";
import { deleteFinishedRule } from "../../lib/server/ruleDeletion";
import { loadRuleLaunchCounts } from "../../lib/server/ruleLaunchCounts";
import { TEAM_RULE_TITLE } from "../../lib/create/teamRule";
import {
  PILOT_RULE_TITLES,
  seedPilotRules,
} from "../../prisma/seed/pilotRules";
import { seedTeamRule } from "../../prisma/seed/teamRule";
import { GET as COPY } from "../../app/api/deleted-rules/[id]/route";
import {
  DELETE as DELETE_RULE,
  GET as READ_RULE,
  PATCH as EDIT_RULE,
} from "../../app/api/rules/[id]/route";
import {
  GET as READ_SHARE,
  PATCH as EDIT_SHARE,
} from "../../app/api/rules/[id]/share/route";
import { GET as PICTURE } from "../../app/api/uploads/[id]/route";
import { DELETE as DELETE_ACCOUNT } from "../../app/api/user/me/route";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const ORIGIN = "https://x.test";

type Write = (..._args: unknown[]) => Promise<unknown>;
type Person = { id: string; email: string; sessionKind?: "login" };

const isDown = () =>
  Object.assign(new Error("connect ECONNREFUSED"), { code: "ESOCKET" });
const isRefused = () =>
  Object.assign(new Error("no such user"), {
    code: "EENVELOPE",
    command: "RCPT TO",
    responseCode: 550,
    response: "550 5.1.1 no such user",
  });

/**
 * What happens to a finished Rule, its people and their PDF when its owner
 * deletes it, against stored rows and real files.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Deleting a Rule on Postgres", () => {
  let uploads: string;
  let run: string;
  let people: string[];
  let ruleIds: string[];
  let title: string;
  let owner: Person;
  let sam: Person;
  let ida: Person;

  const params = (id: string) => ({ params: Promise.resolve({ id }) });
  const ask = (url: string, method = "GET", body?: unknown) =>
    new NextRequest(new URL(url, ORIGIN), {
      method,
      ...(body === undefined
        ? {}
        : {
            headers: { "content-type": "application/json" },
            body: JSON.stringify(body),
          }),
    });

  async function account(name: string): Promise<Person> {
    const email = `${name}-${run}@example.org`;
    people.push(email);
    const { id } = await prisma.user.create({ data: { email } });
    return { id, email, sessionKind: "login" };
  }

  type Invited = Omit<
    Prisma.RuleStakeholderUncheckedCreateWithoutRuleInput,
    "email"
  >;

  /** An invitation whose email went out. `person` accepted it. */
  function invited(person: Person | string, over: Invited = {}) {
    return typeof person === "string"
      ? { email: person, invitedByUserId: owner.id, ...over }
      : {
          email: person.email,
          userId: person.id,
          acceptedAt: new Date(),
          invitedByUserId: owner.id,
          ...over,
        };
  }

  async function rule(
    stakeholders: ReturnType<typeof invited>[],
    over: Partial<Prisma.PublishedRuleUncheckedCreateInput> = {},
  ): Promise<string> {
    const row = await prisma.publishedRule.create({
      data: {
        userId: owner.id,
        title,
        document: { sections: [] },
        ...over,
        stakeholders: { create: stakeholders },
      },
    });
    ruleIds.push(row.id);
    return row.id;
  }

  const pictureFile = (id: string) => path.join(uploads, `${id}.png`);

  async function picture(ruleId: string): Promise<string> {
    const id = randomUUID();
    writeFileSync(pictureFile(id), "picture");
    await prisma.upload.create({
      data: {
        id,
        userId: owner.id,
        mimeType: "image/png",
        byteLength: 7,
        purpose: "communityAvatar",
        ruleId,
      },
    });
    await prisma.publishedRule.update({
      where: { id: ruleId },
      data: { document: { sections: [], logo: `/api/uploads/${id}` } },
    });
    return id;
  }

  async function as<T>(person: Person | null, work: () => Promise<T>) {
    getSessionUserMock.mockResolvedValue(person);
    try {
      return await work();
    } finally {
      getSessionUserMock.mockResolvedValue(owner);
    }
  }

  const reads = (person: Person | null, id: string) =>
    as(person, async () => {
      const res = await READ_RULE(ask(`/api/rules/${id}`), params(id));
      return res.status === 200;
    });
  const sees = (person: Person | null, id: string) =>
    as(person, async () => {
      const res = await PICTURE(ask(`/api/uploads/${id}`), params(id));
      return res.status === 200;
    });

  const pressDelete = (id: string) =>
    DELETE_RULE(ask(`/api/rules/${id}`, "DELETE"), params(id));
  const pressDeleteAccount = () =>
    DELETE_ACCOUNT(ask("/api/user/me", "DELETE"), undefined);

  const stored = (id: string) =>
    prisma.publishedRule.findUnique({
      where: { id },
      include: { stakeholders: { orderBy: { email: "asc" } } },
    });
  const waitingFor = async (id: string) =>
    (await stored(id))?.stakeholders.map((row) => row.email) ?? null;
  const mailedTo = (): string[] =>
    sendCopyMock.mock.calls.map(([mail]) => mail.to).sort();
  const until = (check: () => Promise<void>) =>
    vi.waitFor(check, { timeout: 5_000, interval: 20 });
  const untilGone = (id: string) =>
    until(async () => expect(await stored(id)).toBeNull());
  const untilTried = (count: number) =>
    until(async () => {
      expect(sendCopyMock).toHaveBeenCalledTimes(count);
      expect(
        await prisma.ruleStakeholder.count({
          where: { ruleId: { in: ruleIds }, copyTryAt: { not: null } },
        }),
      ).toBe(0);
    });

  /** Holds the mail to each address until the test lets it go. */
  function holdMail() {
    const held = new Map<string, () => void>();
    sendCopyMock.mockImplementation(
      ({ to }: { to: string }) =>
        new Promise<void>((resolve) => held.set(to, resolve)),
    );
    return async (to: string) => {
      await until(async () => expect(held.has(to)).toBe(true));
      held.get(to)!();
    };
  }

  const openCopy = (url: string) =>
    COPY(ask(url), params(new URL(url).pathname.split("/").at(-1)!));

  function later(ms: number) {
    const now = Date.now() + ms;
    vi.useFakeTimers({ toFake: ["Date"], now });
    vi.setSystemTime(now);
  }

  /** Runs whole-database jobs without keeping what they did. */
  async function rolledBack(
    work: (_db: PrismaClient) => Promise<void>,
  ): Promise<void> {
    const undo = new Error("undo");
    await prisma
      .$transaction(
        async (tx) => {
          await work(tx as unknown as PrismaClient);
          throw undo;
        },
        { timeout: 20_000 },
      )
      .catch((err) => {
        if (err !== undo) throw err;
      });
  }

  /** The database, with `run` called just before the deleting transaction. */
  function beforeLock(run: (_attempt: number) => Promise<void>): PrismaClient {
    let attempt = 0;
    return new Proxy(prisma, {
      get(db, key) {
        if (key !== "$transaction") return Reflect.get(db, key);
        return async (...args: Parameters<typeof prisma.$transaction>) => {
          attempt += 1;
          await run(attempt);
          return db.$transaction(...args);
        };
      },
    });
  }

  beforeAll(() => {
    if (!["127.0.0.1", "localhost"].includes(new URL(databaseUrl).hostname)) {
      throw new Error("TEST_DATABASE_URL must be a local database");
    }
    uploads = mkdtempSync(path.join(tmpdir(), "rule-deletion-"));
  });

  beforeEach(async () => {
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
    vi.stubEnv("SESSION_SECRET", "test-pepper-16chars");
    vi.stubEnv("UPLOAD_ROOT", uploads);
    run = randomUUID().slice(0, 8);
    title = `Juniper Street ${run}`;
    people = [];
    ruleIds = [];
    exportFault.title = null;
    owner = await account("owner");
    sam = await account("sam");
    ida = await account("ida");
    getSessionUserMock.mockResolvedValue(owner);
    sendCopyMock.mockReset();
    sendCopyMock.mockResolvedValue(undefined);
  });

  afterEach(async () => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    await prisma.deletedRuleCopy.deleteMany({
      where: { ruleId: { in: ruleIds } },
    });
    await prisma.adminRuleReadLog.deleteMany({
      where: { ruleId: { in: ruleIds } },
    });
    await prisma.upload.deleteMany({ where: { ruleId: { in: ruleIds } } });
    await prisma.publishedRule.deleteMany({ where: { id: { in: ruleIds } } });
    await prisma.user.deleteMany({ where: { email: { in: people } } });
  });

  afterAll(async () => {
    await prisma.$disconnect();
    rmSync(uploads, { recursive: true, force: true });
  });

  describe.each([
    {
      name: "a Rule",
      press: pressDelete,
      remove: (db: PrismaClient, ruleId: string) =>
        deleteFinishedRule(db, { ruleId, origin: ORIGIN }).then(() => {}),
      accountIsKept: true,
    },
    {
      name: "the account it is in",
      press: () => pressDeleteAccount(),
      remove: (db: PrismaClient) =>
        deleteAccount(db, { userId: owner.id, origin: ORIGIN }),
      accountIsKept: false,
    },
  ])("deleting $name", ({ press, remove, accountIsKept }) => {
    const hasAccount = async () =>
      (await prisma.user.count({ where: { id: owner.id } })) === 1;

    it("ends each person's access only when their own mail is out", async () => {
      const release = holdMail();
      const id = await rule([invited(sam), invited(ida)]);
      const logo = await picture(id);

      expect((await press(id)).status).toBe(200);

      expect(await hasAccount()).toBe(accountIsKept);
      expect(await reads(owner, id)).toBe(false);
      expect(await listProfileRulesForUser(owner.id, null)).toEqual([]);
      for (const person of [sam, ida]) {
        expect(await reads(person, id)).toBe(true);
        expect(await sees(person, logo)).toBe(true);
        expect(await listProfileRulesForUser(person.id, null)).toHaveLength(1);
      }

      await release(sam.email);
      await until(async () => expect(await reads(sam, id)).toBe(false));
      expect(await sees(sam, logo)).toBe(false);
      expect(await reads(ida, id)).toBe(true);
      expect(await sees(ida, logo)).toBe(true);

      await release(ida.email);
      await untilGone(id);
      await until(async () =>
        expect(existsSync(pictureFile(logo))).toBe(false),
      );
      expect(await prisma.upload.count({ where: { id: logo } })).toBe(0);
      expect(mailedTo()).toEqual([ida.email, sam.email].sort());
    });

    it("mails a PDF whose link works for 30 days", async () => {
      const id = await rule([invited(sam)]);
      await press(id);
      await untilGone(id);

      const [mail] = sendCopyMock.mock.calls[0]!;
      expect(mail).toMatchObject({ to: sam.email, communityName: title });
      expect(Buffer.from(mail.pdf.content).subarray(0, 5).toString()).toBe(
        "%PDF-",
      );
      const linked = await openCopy(mail.pdfUrl);
      expect(linked.status).toBe(200);
      expect(Buffer.from(await linked.arrayBuffer())).toEqual(
        Buffer.from(mail.pdf.content),
      );
      expect((await openCopy(`${mail.pdfUrl}x`)).status).toBe(404);

      later(29 * DAY_MS);
      expect((await openCopy(mail.pdfUrl)).status).toBe(200);
      const copies = { where: { ruleId: id } };
      await rolledBack(async (db) => {
        await pruneExpiredRecords(db);
        expect(await db.deletedRuleCopy.count(copies)).toBe(1);
      });
      later(DAY_MS + HOUR_MS);
      expect((await openCopy(mail.pdfUrl)).status).toBe(404);
      await rolledBack(async (db) => {
        await pruneExpiredRecords(db);
        expect(await db.deletedRuleCopy.count(copies)).toBe(0);
      });
    });

    it("keeps everyone's access while mail is down and finishes when it is back", async () => {
      sendCopyMock.mockRejectedValue(isDown());
      const id = await rule([invited(sam), invited(ida)]);
      expect((await press(id)).status).toBe(200);
      await until(async () => expect(sendCopyMock).toHaveBeenCalled());
      await untilTried(sendCopyMock.mock.calls.length);

      later(3 * DAY_MS);
      expect(await sendDueDeletedRuleCopies(prisma)).toMatchObject({
        sent: 0,
        waitingRules: 1,
        waitingPeople: 2,
      });
      expect(await reads(sam, id)).toBe(true);
      expect(await reads(ida, id)).toBe(true);

      sendCopyMock.mockReset();
      sendCopyMock.mockResolvedValue(undefined);
      later(HOUR_MS);
      expect(await sendDueDeletedRuleCopies(prisma)).toEqual({
        sent: 2,
        failed: 0,
        waitingRules: 0,
        waitingPeople: 0,
      });
      expect(await stored(id)).toBeNull();
      expect(mailedTo()).toEqual([ida.email, sam.email].sort());

      // The 30 days count from the mail, not from the day it was deleted.
      later(29 * DAY_MS);
      const [mail] = sendCopyMock.mock.calls[0]!;
      expect((await openCopy(mail.pdfUrl)).status).toBe(200);
    });

    it("keeps the Rule for a refused address alone and asks less and less often", async () => {
      const refused = `gone-${run}@example.org`;
      sendCopyMock.mockImplementation(async ({ to }: { to: string }) => {
        if (to === refused) throw isRefused();
      });
      const id = await rule([invited(sam), invited(refused), invited(ida)]);
      await press(id);
      await until(async () => {
        expect(await waitingFor(id)).toEqual([refused]);
        expect((await stored(id))?.stakeholders[0]?.copyRefusals).toBe(1);
      });
      expect(await reads(sam, id)).toBe(false);
      expect(await reads(ida, id)).toBe(false);

      sendCopyMock.mockClear();
      const triedAt: number[] = [];
      for (let hour = 1; hour <= 5 * 24; hour += 1) {
        later(HOUR_MS);
        await sendDueDeletedRuleCopies(prisma);
        if (sendCopyMock.mock.calls.length > triedAt.length) triedAt.push(hour);
      }
      expect(triedAt).toEqual([1, 3, 7, 15, 31, 55, 79, 103]);
      expect(await waitingFor(id)).toEqual([refused]);
    });

    it("changes nothing when the PDF cannot be made", async () => {
      exportFault.title = title;
      const id = await rule([invited(sam)]);
      const logo = await picture(id);
      const other = await rule([], { title: "Fern Hall" });
      const before = await stored(id);

      expect((await press(id)).status).toBe(500);

      expect(await stored(id)).toEqual(before);
      expect(await stored(other)).not.toBeNull();
      expect(await hasAccount()).toBe(true);
      expect(await reads(owner, id)).toBe(true);
      expect(await sees(sam, logo)).toBe(true);
      expect(
        await prisma.deletedRuleCopy.count({ where: { ruleId: id } }),
      ).toBe(0);
      expect(sendCopyMock).not.toHaveBeenCalled();
    });

    it("mails each person once when it is pressed twice", async () => {
      const release = holdMail();
      const id = await rule([invited(sam), invited(ida)]);

      const answers = await Promise.all([press(id), press(id)]);
      expect(answers.map((res) => res.status)).toEqual([200, 200]);
      // The hourly job runs while the first mails are still on their way.
      const job = sendDueDeletedRuleCopies(prisma);
      await release(sam.email);
      await release(ida.email);
      await job;
      await untilGone(id);

      expect(mailedTo()).toEqual([ida.email, sam.email].sort());
      expect(
        await prisma.deletedRuleCopy.count({ where: { ruleId: id } }),
      ).toBe(1);
    });

    it("takes over after an hour when the server stopped during a mail", async () => {
      sendCopyMock.mockReturnValue(new Promise(() => {}));
      const id = await rule([invited(sam)]);
      await press(id);
      await until(async () => expect(sendCopyMock).toHaveBeenCalledTimes(1));

      sendCopyMock.mockReset();
      sendCopyMock.mockResolvedValue(undefined);
      later(50 * 60 * 1000);
      await sendDueDeletedRuleCopies(prisma);
      expect(sendCopyMock).not.toHaveBeenCalled();
      expect(await reads(sam, id)).toBe(true);

      later(10 * 60 * 1000);
      await sendDueDeletedRuleCopies(prisma);
      expect(mailedTo()).toEqual([sam.email]);
      expect(await stored(id)).toBeNull();
    });

    it("changes nothing when the server stops before it is marked", async () => {
      const id = await rule([invited(sam)]);
      const before = await stored(id);
      const stops = new Proxy(prisma, {
        get(db, key) {
          if (key !== "$transaction") return Reflect.get(db, key);
          return (
            work: (_tx: Prisma.TransactionClient) => Promise<unknown>,
            opts: object,
          ) =>
            db.$transaction(async (tx) => {
              await work(tx);
              throw new Error("the server stopped");
            }, opts);
        },
      });

      await expect(remove(stops, id)).rejects.toThrow("the server stopped");

      expect(await stored(id)).toEqual(before);
      expect(await hasAccount()).toBe(true);
      expect(sendCopyMock).not.toHaveBeenCalled();
    });

    it("puts an edit that lands in between into the PDF", async () => {
      const id = await rule([invited(sam)]);
      const edited = beforeLock(async (attempt) => {
        if (attempt > 1) return;
        await prisma.publishedRule.update({
          where: { id },
          data: { title: `Edited ${run}` },
        });
      });

      await remove(edited, id);
      await untilGone(id);

      expect(sendCopyMock).toHaveBeenCalledTimes(1);
      expect(sendCopyMock.mock.calls[0]![0].communityName).toBe(
        `Edited ${run}`,
      );
    });

    it("includes someone who was invited in between", async () => {
      const id = await rule([]);
      const more = beforeLock(async (attempt) => {
        if (attempt > 1) return;
        await prisma.ruleStakeholder.create({
          data: { ruleId: id, ...invited(sam) },
        });
      });

      await remove(more, id);
      await untilGone(id);
      expect(mailedTo()).toEqual([sam.email]);
    });

    it("deletes a Rule nobody was invited to at once, without a PDF", async () => {
      const id = await rule([]);
      const logo = await picture(id);
      expect((await press(id)).status).toBe(200);
      expect(await stored(id)).toBeNull();
      expect(existsSync(pictureFile(logo))).toBe(false);
      expect(
        await prisma.deletedRuleCopy.count({ where: { ruleId: id } }),
      ).toBe(0);
      expect(sendCopyMock).not.toHaveBeenCalled();
    });

    it("mails everyone who can open it or was sent an invitation, and nobody else", async () => {
      const old = new Date(Date.now() - 40 * DAY_MS);
      const back = await account("back");
      const at = (name: string) => `${name}-${run}@example.org`;
      const id = await rule([
        invited(sam),
        invited(at("open"), { inviteExpiresAt: new Date(Date.now() + DAY_MS) }),
        invited(at("ran-out"), { inviteExpiresAt: old }),
        invited(at("never-sent"), { sendingAt: old }),
        // Accepted, then deleted that account. The second made a new one.
        invited(at("left"), { acceptedAt: old }),
        invited(back.email, { acceptedAt: old }),
        invited(owner),
      ]);

      await press(id);
      await untilGone(id);

      expect(mailedTo()).toEqual(
        [sam.email, at("open"), at("ran-out"), back.email].sort(),
      );
    });

    it("lets a waiting person delete their account, and finishes without them", async () => {
      sendCopyMock.mockRejectedValue(isDown());
      const id = await rule([invited(sam)]);
      await press(id);
      await untilTried(1);

      const res = await as(sam, () => pressDeleteAccount());
      expect(res.status).toBe(200);
      expect(await stored(id)).toBeNull();
      expect(
        await prisma.ruleStakeholder.count({ where: { email: sam.email } }),
      ).toBe(0);
    });
  });

  it("gives access up to an hour longer when the row outlives its mail", async () => {
    const id = await rule([invited(sam)]);
    let failures = 0;
    const failing = new Proxy(prisma, {
      get(db, key) {
        if (key !== "ruleStakeholder") return Reflect.get(db, key);
        return new Proxy(db.ruleStakeholder, {
          get(table, method) {
            if (method !== "deleteMany") return Reflect.get(table, method);
            return async () => {
              failures += 1;
              throw new Error("the database stopped");
            };
          },
        });
      },
    });
    await deleteFinishedRule(failing, { ruleId: id, origin: ORIGIN });
    await until(async () => expect(failures).toBe(3));
    expect(await reads(sam, id)).toBe(true);

    later(HOUR_MS);
    await sendDueDeletedRuleCopies(prisma);
    expect(mailedTo()).toEqual([sam.email, sam.email]);
    expect(await stored(id)).toBeNull();
  });

  it("deletes an account's other Rules at once and leaves the waiting one its picture", async () => {
    sendCopyMock.mockRejectedValue(isDown());
    const shared = await rule([invited(sam)]);
    const own = await rule([]);
    const [sharedLogo, ownLogo] = [await picture(shared), await picture(own)];

    expect((await pressDeleteAccount()).status).toBe(200);

    expect(await stored(own)).toBeNull();
    expect(existsSync(pictureFile(ownLogo))).toBe(false);
    expect(await sees(sam, sharedLogo)).toBe(true);
  });

  it("deletes nothing of an account when one of its PDFs cannot be made", async () => {
    exportFault.title = "Fern Hall";
    const good = await rule([invited(sam)]);
    const bad = await rule([invited(ida)], { title: "Fern Hall" });

    expect((await pressDeleteAccount()).status).toBe(500);

    expect(await prisma.user.count({ where: { id: owner.id } })).toBe(1);
    expect((await stored(good))?.userId).toBe(owner.id);
    expect((await stored(bad))?.userId).toBe(owner.id);
    expect(sendCopyMock).not.toHaveBeenCalled();
  });

  describe("while people wait for their PDF, nothing mistakes the Rule for", () => {
    const old = new Date(Date.now() - 400 * DAY_MS);

    async function waitingRule(
      over: Partial<Prisma.PublishedRuleUncheckedCreateInput> = {},
    ) {
      sendCopyMock.mockRejectedValue(isDown());
      const id = await rule([invited(sam)], {
        visibility: "public_and_featured",
        shareSlug: `slug-${run}`,
        createdAt: old,
        ...over,
      });
      expect((await pressDelete(id)).status).toBe(200);
      await untilTried(1);
      return id;
    }

    it("an old guest Rule", async () => {
      const id = await waitingRule();
      const guest = await rule([], { userId: null, createdAt: old });
      await rolledBack(async (db) => {
        await pruneExpiredRecords(db);
        const kept = await db.publishedRule.findMany({
          where: { id: { in: [id, guest] } },
          select: { id: true },
        });
        expect(kept).toEqual([{ id }]);
      });
    });

    it("a Rule of the team or a pilot", async () => {
      const ids = [];
      for (const [index, name] of [
        TEAM_RULE_TITLE,
        PILOT_RULE_TITLES[0],
      ].entries()) {
        sendCopyMock.mockReset();
        ids.push(
          await waitingRule({ title: name, shareSlug: `slug-${run}-${index}` }),
        );
      }
      const rows = (db: PrismaClient) =>
        db.publishedRule.findMany({
          where: { id: { in: ids } },
          orderBy: { id: "asc" },
        });
      const before = await rows(prisma);
      await rolledBack(async (db) => {
        await seedTeamRule(db);
        await seedPilotRules(db);
        expect(await rows(db)).toEqual(before);
      });
    });

    it("a Rule to count, list, open by link or claim", async () => {
      const place = `Place ${run}`;
      const claimTokenHash = randomUUID().replaceAll("-", "").repeat(2);
      const id = await rule([invited(sam)], {
        visibility: "public_and_featured",
        shareSlug: `slug-${run}`,
        communityLocation: place,
        claimTokenHash,
      });
      const listed = async () =>
        (await listListedPublishedRules(100))?.some((row) => row.id === id);
      const counted = async () => JSON.stringify(await loadRuleLaunchCounts());
      const before = await counted();
      expect(await listed()).toBe(true);

      sendCopyMock.mockRejectedValue(isDown());
      await pressDelete(id);
      await untilTried(1);

      expect(await listed()).toBe(false);
      expect(await counted()).not.toBe(before);
      expect(await reads(null, id)).toBe(false);
      expect(await stored(id)).toMatchObject({
        visibility: "private",
        shareSlug: null,
        userId: null,
        followUpEmailSentAt: null,
      });
      expect(await claimGuestRulesByHashes(ida.id, [claimTokenHash])).toBe(0);
      expect(await reads(ida, id)).toBe(false);
    });

    it("a Rule a named admin can read or feature", async () => {
      vi.stubEnv("RULE_ADMIN_EMAILS", ida.email);
      const open = await rule([]);
      expect(await reads(ida, open)).toBe(true);

      const id = await waitingRule();
      expect(await reads(ida, id)).toBe(false);
      const [read, feature] = await as(ida, () =>
        Promise.all([
          READ_SHARE(ask(`/api/rules/${id}/share`), params(id)),
          EDIT_SHARE(
            ask(`/api/rules/${id}/share`, "PATCH", {
              visibility: "public_and_featured",
            }),
            params(id),
          ),
        ]),
      );
      expect([read.status, feature.status]).toEqual([404, 404]);
      expect((await stored(id))?.visibility).toBe("private");
    });
  });

  it.each([
    {
      change: "an edit",
      write: [() => prisma.publishedRule, "update"] as const,
      send: (id: string) =>
        EDIT_RULE(
          ask(`/api/rules/${id}`, "PATCH", {
            title: "Too late",
            summary: null,
            document: { sections: [] },
          }),
          params(id),
        ),
    },
    {
      change: "a Share change",
      write: [() => prisma, "$transaction"] as const,
      send: (id: string) =>
        EDIT_SHARE(
          ask(`/api/rules/${id}/share`, "PATCH", {
            visibility: "shared_by_link",
            communityAgreed: true,
          }),
          params(id),
        ),
    },
  ])("refuses $change that was already on its way", async ({ write, send }) => {
    sendCopyMock.mockRejectedValue(isDown());
    const id = await rule([invited(sam)]);
    // The request has read the Rule. It is deleted just before the write.
    const [target, method] = write;
    const client = target() as unknown as Record<string, Write>;
    const real = client[method]!.bind(client);
    client[method] = async (...args) => {
      client[method] = real;
      await deleteFinishedRule(prisma, { ruleId: id, origin: ORIGIN });
      return real(...args);
    };

    const res = await send(id);

    expect(res.status).toBe(404);
    expect(await stored(id)).toMatchObject({
      title,
      userId: null,
      visibility: "private",
      shareSlug: null,
    });
  });
});
