import { randomUUID } from "node:crypto";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { type Prisma, PrismaClient } from "@prisma/client";
import { NextRequest } from "next/server";
import sharp from "sharp";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  onTestFinished,
  vi,
} from "vitest";

const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
const getSessionUserMock = vi.fn();
const sendCopyMock = vi.fn();
const sendInviteMock = vi.fn();
const sendFollowUpMock = vi.fn();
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
  getInviteSession: async () => null,
  getRuleReader: async () => ({
    user: await getSessionUserMock(),
    isInviteSession: false,
  }),
  clearSessionCookie: async () => {},
  createSessionForUser: async () => ({ token: "t", expiresAt: new Date() }),
  setSessionCookie: async () => {},
  getValidatedSessionTokenHashForUser: async () => null,
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => undefined, set: () => {} }),
}));

vi.mock("../../lib/logger", () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn(), debug: vi.fn() },
}));

vi.mock("../../lib/server/mail", () => ({
  checkDeletedRuleMailServer: async () => {},
  sendDeletedRuleEmail: (...args: unknown[]) => sendCopyMock(...args),
  sendRuleStakeholderInviteEmail: (...args: unknown[]) =>
    sendInviteMock(...args),
  sendRuleFollowUpEmail: (...args: unknown[]) => sendFollowUpMock(...args),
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

vi.mock("../../lib/server/rulePdfProcess", async () => {
  const { makeRulePdf } = await import("../../lib/server/rulePdf");
  return { makeRulePdfInOwnProcess: makeRulePdf };
});

import { prisma } from "../../lib/server/db";
import { deleteAccount } from "../../lib/server/accountDeletion";
import { sendDueDeletedRuleCopies } from "../../lib/server/deletedRuleCopies";
import {
  forgetOldInviteCodes,
  isInviteToDeletedRule,
} from "../../lib/server/deletedRuleInvites";
import {
  listListedPublishedRules,
  listProfileRulesForUser,
} from "../../lib/server/publishedRules";
import { claimGuestRulesByHashes } from "../../lib/server/guestRuleClaim";
import { hashSessionToken } from "../../lib/server/hash";
import { PDF_LIMITS } from "../../lib/server/onePdfAtATime";
import { pruneExpiredRecords } from "../../lib/server/pruneExpiredRecords";
import { deleteFinishedRule } from "../../lib/server/ruleDeletion";
import { RULE_LOCK_TRANSACTION } from "../../lib/server/ruleLock";
import { sendDueRuleFollowUpEmails } from "../../lib/server/ruleFollowUp";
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
import { GET as DOWNLOAD } from "../../app/api/rules/[id]/export/[format]/route";
import { POST as ACCEPT } from "../../app/api/invites/rule-stakeholder/verify/route";
import { POST as ASK_FOR_NEW_LINK } from "../../app/api/invites/rule-stakeholder/resend/route";
import { POST as FINISH } from "../../app/api/rules/route";
import { DELETE as REMOVE_PERSON } from "../../app/api/rules/[id]/stakeholders/[stakeholderId]/route";
import { POST as RESEND } from "../../app/api/rules/[id]/stakeholders/[stakeholderId]/resend/route";
import { POST as INVITE } from "../../app/api/rules/[id]/stakeholders/route";
import { GET as PICTURE } from "../../app/api/uploads/[id]/route";
import { POST as CHANGE_EMAIL } from "../../app/api/user/email-change/verify/route";
import { DELETE as DELETE_ACCOUNT } from "../../app/api/user/me/route";
import { holdPdfLock, untilPdfLockIsWaitedFor } from "../utils/pdfLock";
import { pdfWords } from "../utils/pdfWords";
import { rolledBack } from "../utils/rolledBack";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const ORIGIN = "https://x.test";
const PEPPER = "test-pepper-16chars";

type Write = (..._args: unknown[]) => Promise<unknown>;
type Person = { id: string; email: string; sessionKind?: "login" };

const isDown = () =>
  Object.assign(new Error("connect ECONNREFUSED"), {
    code: "ESOCKET",
    syscall: "connect",
  });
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
  /** A second connection, for the deletion that another request crosses. */
  let elsewhere: PrismaClient;
  let uploads: string;
  let run: string;
  let people: string[];
  let ruleIds: string[];
  let title: string;
  let owner: Person;
  let sam: Person;
  let ida: Person;
  /** Lets go of each mail a test holds. */
  let onTheirWay: (() => void)[];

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
  const pressDeleteAccount = (shown = owner) =>
    DELETE_ACCOUNT(
      new NextRequest(new URL("/api/user/me", ORIGIN), {
        method: "DELETE",
        headers: { "X-Shown-Account": shown.id },
      }),
      undefined,
    );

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
  /** The mails go out after the answer, one run at a time. */
  const untilIdle = () =>
    until(async () => {
      const { deletedRuleCopies } = globalThis as {
        deletedRuleCopies?: { running: boolean };
      };
      expect(deletedRuleCopies?.running ?? false).toBe(false);
    });
  /** The hourly job, once nothing is on its way any more. */
  const runJob = async () => {
    await untilIdle();
    return sendDueDeletedRuleCopies(prisma);
  };
  /** Mail was down, so one mail was tried twice and nothing written down for it. */
  async function untilTried() {
    await untilIdle();
    expect(sendCopyMock).toHaveBeenCalledTimes(2);
    expect(
      await prisma.ruleStakeholder.count({
        where: { ruleId: { in: ruleIds }, copyTryAt: { not: null } },
      }),
    ).toBe(0);
  }

  /** Holds the mail to each address until the test lets it go. */
  function holdMail() {
    const held = new Map<string, () => void>();
    sendCopyMock.mockImplementation(
      ({ to }: { to: string }) =>
        new Promise<void>((resolve) => {
          held.set(to, resolve);
          onTheirWay.push(resolve);
        }),
    );
    return async (to: string) => {
      await until(async () => expect(held.has(to)).toBe(true));
      held.get(to)!();
    };
  }

  /** Opens the link that changes the address of `person`'s account. */
  async function changeEmail(person: Person, name: string): Promise<string> {
    const newEmail = `${name}-${run}@example.org`;
    const token = `change-${randomUUID()}`;
    people.push(newEmail);
    await prisma.emailChangeToken.create({
      data: {
        userId: person.id,
        newEmail,
        tokenHash: hashSessionToken(token, PEPPER),
        expiresAt: new Date(Date.now() + HOUR_MS),
      },
    });
    const body = new FormData();
    body.set("token", token);
    const res = await CHANGE_EMAIL(
      new NextRequest(new URL("/api/user/email-change/verify", ORIGIN), {
        method: "POST",
        body,
      }),
    );
    expect(res.headers.get("location")).toContain("email_change=ok");
    return newEmail;
  }

  /** What an invited person's email holds, and the row it belongs to. */
  const linkToken = (name: string) => `link-${name}-${run}`;
  const linkCode = (name: string) => hashSessionToken(linkToken(name), PEPPER);
  const withLink = (name: string, over: Invited = {}): Invited => ({
    inviteTokenHash: linkCode(name),
    inviteExpiresAt: new Date(Date.now() - DAY_MS),
    ...over,
  });
  const saysDeleted = (name: string) =>
    isInviteToDeletedRule(prisma, linkToken(name));
  const askForNewLink = async (name: string, email: string) => {
    const request = ask("/api/invites/rule-stakeholder/resend", "POST", {
      token: linkToken(name),
      email,
    });
    // The route takes one a minute from each network.
    request.headers.set("x-forwarded-for", randomUUID());
    const res = await ASK_FOR_NEW_LINK(request, undefined);
    return res.json();
  };
  /** What an old email leads to: the page, and the answer to two addresses. */
  const answersTo = async (name: string) => ({
    page: await saysDeleted(name),
    own: await askForNewLink(name, `${name}-${run}@example.org`),
    guessed: await askForNewLink(name, `guess-${run}@example.org`),
  });
  const DELETED = {
    page: true,
    own: { ok: true, ruleDeleted: true },
    guessed: { ok: true, ruleDeleted: true },
  };
  const EXPIRED = { page: false, own: { ok: true }, guessed: { ok: true } };
  const keptCodes = (...names: string[]) =>
    prisma.deletedRuleInvite.count({
      where: { tokenHash: { in: names.map(linkCode) } },
    });

  const openCopy = (url: string) =>
    COPY(ask(url), params(new URL(url).pathname.split("/").at(-1)!));

  function setClock(now: number) {
    vi.useFakeTimers({ toFake: ["Date"], now });
    vi.setSystemTime(now);
  }
  const later = (ms: number) => setClock(Date.now() + ms);

  /** A PDF is made in a transaction of its own, before the one that deletes. */
  const isForPdf = (opts: object) => opts !== RULE_LOCK_TRANSACTION;

  const standsStillBehind = (pid: number) =>
    until(async () => {
      const [row] = await prisma.$queryRaw<{ blocked: bigint }[]>`
        SELECT count(*) AS blocked FROM pg_stat_activity
        WHERE ${pid} = ANY(pg_blocking_pids(pid))`;
      expect(Number(row!.blocked)).toBeGreaterThan(0);
    });

  /**
   * Runs a deletion up to its commit and waits there, so a request can still
   * read the Rule as its owner's. `commit` lets it go once `request` has either
   * answered or stands still behind the deletion.
   */
  async function holdDeletion(remove: (_db: PrismaClient) => Promise<void>) {
    let release!: () => void;
    const released = new Promise<void>((resolve) => (release = resolve));
    let pid = 0;
    const deletion = remove(
      new Proxy(elsewhere, {
        get(db, key) {
          if (key !== "$transaction") return Reflect.get(db, key);
          return (
            work: (_tx: Prisma.TransactionClient) => Promise<unknown>,
            opts: object,
          ) => {
            if (isForPdf(opts)) return db.$transaction(work, opts);
            return db.$transaction(async (tx) => {
              const done = await work(tx);
              const [own] = await tx.$queryRaw<
                { pid: number }[]
              >`SELECT pg_backend_pid() AS pid`;
              pid = own!.pid;
              await released;
              return done;
            }, opts);
          };
        },
      }),
    );
    await until(async () => expect(pid).not.toBe(0));

    return {
      async commit(request: Promise<unknown>) {
        try {
          await Promise.race([request, standsStillBehind(pid)]);
        } finally {
          release();
        }
        await deletion;
      },
    };
  }

  /** The daily job. No file goes, because its row comes back. */
  const prune = (db: PrismaClient, now = new Date()) =>
    pruneExpiredRecords(db, now, { deleteUploadFiles: async () => [] });

  /** The database, with `run` called just before the deleting transaction. */
  function beforeLock(run: (_attempt: number) => Promise<void>): PrismaClient {
    let attempt = 0;
    return new Proxy(prisma, {
      get(db, key) {
        if (key !== "$transaction") return Reflect.get(db, key);
        return async (
          work: (_tx: Prisma.TransactionClient) => Promise<unknown>,
          opts: object,
        ) => {
          if (!isForPdf(opts)) {
            attempt += 1;
            await run(attempt);
          }
          return db.$transaction(work, opts);
        };
      },
    });
  }

  beforeAll(async () => {
    elsewhere = new PrismaClient({ datasourceUrl: databaseUrl, log: [] });
    uploads = mkdtempSync(path.join(tmpdir(), "rule-deletion-"));
    // Refuses before a test writes or deletes anything.
    await onThrowawayDatabase(prisma, databaseUrl, async () => {});
  });

  beforeEach(async () => {
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
    vi.stubEnv("SESSION_SECRET", PEPPER);
    vi.stubEnv("UPLOAD_ROOT", uploads);
    run = randomUUID().slice(0, 8);
    title = `Juniper Street ${run}`;
    people = [];
    ruleIds = [];
    onTheirWay = [];
    exportFault.title = null;
    await prisma.jobLease.deleteMany();
    owner = await account("owner");
    sam = await account("sam");
    ida = await account("ida");
    getSessionUserMock.mockResolvedValue(owner);
    sendCopyMock.mockReset();
    sendCopyMock.mockResolvedValue(undefined);
    sendInviteMock.mockReset();
    sendInviteMock.mockResolvedValue(undefined);
    sendFollowUpMock.mockReset();
    sendFollowUpMock.mockResolvedValue(undefined);
  });

  afterEach(async () => {
    sendCopyMock.mockReset();
    sendCopyMock.mockResolvedValue(undefined);
    for (const letGo of onTheirWay) letGo();
    await untilIdle();
    vi.useRealTimers();
    vi.unstubAllEnvs();
    await prisma.deletedRuleCopy.deleteMany({
      where: { ruleId: { in: ruleIds } },
    });
    await prisma.deletedRuleInvite.deleteMany({
      where: {
        tokenHash: {
          in: ["sam", "late", "unsent", "removed"].map((name) =>
            hashSessionToken(linkToken(name), PEPPER),
          ),
        },
      },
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
    await elsewhere.$disconnect();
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
      await until(async () =>
        expect(await prisma.upload.count({ where: { id: logo } })).toBe(0),
      );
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
      await rolledBack(prisma, async (db) => {
        await prune(db);
        expect(await db.deletedRuleCopy.count(copies)).toBe(1);
      });
      later(DAY_MS + HOUR_MS);
      expect((await openCopy(mail.pdfUrl)).status).toBe(404);
      await rolledBack(prisma, async (db) => {
        await prune(db);
        expect(await db.deletedRuleCopy.count(copies)).toBe(0);
      });
    });

    it("puts the Rule's logo in the PDF, or the community's letter when it has none", async () => {
      const plain = await rule([invited(ida)]);
      const id = await rule([invited(sam)]);
      const logo = await picture(id);
      writeFileSync(
        pictureFile(logo),
        await sharp({
          create: { width: 40, height: 20, channels: 3, background: "#c00" },
        })
          .webp()
          .toBuffer(),
      );
      await prisma.publishedRule.update({
        where: { id },
        data: {
          document: {
            sections: [],
            communityAvatarUrl: `/api/uploads/${logo}`,
          },
        },
      });

      for (const each of [id, plain]) await press(each);
      await untilGone(id);
      await untilGone(plain);

      const pdfFor = (person: Person) =>
        Buffer.from(
          sendCopyMock.mock.calls.find(([mail]) => mail.to === person.email)![0]
            .pdf.content,
        ).toString("latin1");
      expect(pdfFor(sam)).toContain("/DCTDecode");
      expect(pdfFor(ida)).not.toContain("/DCTDecode");
    });

    it("keeps everyone's access while mail is down and finishes when it is back", async () => {
      sendCopyMock.mockRejectedValue(isDown());
      const id = await rule([invited(sam), invited(ida)]);
      expect((await press(id)).status).toBe(200);
      await untilTried();

      later(3 * DAY_MS);
      expect(await runJob()).toMatchObject({ sent: 0, stopped: "mailDown" });
      expect(await waitingFor(id)).toEqual([ida.email, sam.email]);
      expect(await reads(sam, id)).toBe(true);
      expect(await reads(ida, id)).toBe(true);

      sendCopyMock.mockReset();
      sendCopyMock.mockResolvedValue(undefined);
      later(HOUR_MS);
      expect(await runJob()).toMatchObject({
        sent: 2,
        failed: 0,
        needsAttention: false,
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
        expect((await stored(id))?.stakeholders[0]?.copyTries).toBe(1);
      });
      expect(await reads(sam, id)).toBe(false);
      expect(await reads(ida, id)).toBe(false);

      sendCopyMock.mockClear();
      const triedAt: number[] = [];
      for (let hour = 1; hour <= 5 * 24; hour += 1) {
        later(HOUR_MS);
        await runJob();
        if (sendCopyMock.mock.calls.length > triedAt.length) triedAt.push(hour);
      }
      expect(triedAt).toEqual([1, 3, 7, 15, 31, 55, 79, 103]);
      expect(await waitingFor(id)).toEqual([refused]);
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
      holdMail();
      const id = await rule([invited(sam)]);
      await press(id);
      await until(async () => expect(sendCopyMock).toHaveBeenCalledTimes(1));

      sendCopyMock.mockReset();
      sendCopyMock.mockResolvedValue(undefined);
      later(HOUR_MS);
      expect(await sendDueDeletedRuleCopies(prisma)).toMatchObject({
        stopped: "anotherRun",
      });
      expect(sendCopyMock).not.toHaveBeenCalled();
      expect(await reads(sam, id)).toBe(true);

      // Nobody gives the lease back. It ends by itself.
      await prisma.jobLease.updateMany({ data: { endsAt: new Date(0) } });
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
          ) => {
            if (isForPdf(opts)) return db.$transaction(work, opts);
            return db.$transaction(async (tx) => {
              await work(tx);
              throw new Error("the server stopped");
            }, opts);
          };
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

    it("tells whoever has an invitation that the Rule was deleted, before and after their PDF", async () => {
      const release = holdMail();
      const late = `late-${run}@example.org`;
      const id = await rule([
        invited(sam, withLink("sam")),
        invited(late, withLink("late")),
        invited(owner, withLink("unsent")),
      ]);
      expect(await saysDeleted("late")).toBe(false);

      await press(id);

      const answers = async () => ({
        late: await askForNewLink("late", late),
        // The link decides, so the address asked for gives nothing away.
        guessed: await askForNewLink("late", `guess-${run}@example.org`),
        sam: await saysDeleted("sam"),
        unsent: await saysDeleted("unsent"),
        otherLink: await askForNewLink("nobody", `other-${run}@example.org`),
      });
      const deleted = {
        late: { ok: true, ruleDeleted: true },
        guessed: { ok: true, ruleDeleted: true },
        sam: true,
        unsent: true,
        otherLink: { ok: true },
      };
      expect(await answers()).toEqual(deleted);
      const { deletingSince } = (await stored(id))!;

      later(HOUR_MS / 2);
      await release(sam.email);
      await release(late);
      await untilGone(id);
      // Counted from the deletion, not from the end of the wait.
      expect(
        await prisma.deletedRuleInvite.findUnique({
          where: { tokenHash: hashSessionToken(linkToken("late"), PEPPER) },
          select: { deletedAt: true },
        }),
      ).toEqual({ deletedAt: deletingSince });
      later(HOUR_MS);
      expect(await answers()).toEqual(deleted);
      expect(sendInviteMock).not.toHaveBeenCalled();
    });

    /** Sam accepted, `late` never did, and both wait while mail is down. */
    async function deletedWhileMailIsDown() {
      sendCopyMock.mockRejectedValue(isDown());
      const late = `late-${run}@example.org`;
      const id = await rule([
        invited(sam, withLink("sam")),
        invited(late, withLink("late")),
      ]);
      await press(id);
      await untilTried();
      const { deletingSince } = (await stored(id))!;
      return { id, late, lastMoment: deletingSince!.getTime() + 30 * DAY_MS };
    }
    const mailIsBack = () => {
      sendCopyMock.mockReset();
      sendCopyMock.mockResolvedValue(undefined);
    };

    it.each([
      { when: "before the daily job ran", jobRan: false },
      { when: "after the daily job", jobRan: true },
    ])(
      "says so for 30 days to those who still wait and mails them their PDF later, $when",
      async ({ jobRan }) => {
        const { id, late, lastMoment } = await deletedWhileMailIsDown();
        const codes = async () =>
          (await stored(id))!.stakeholders.map((row) => row.inviteTokenHash);
        const dailyJob = () => forgetOldInviteCodes(prisma, new Date());

        setClock(lastMoment);
        if (jobRan) await dailyJob();
        expect(await codes()).toEqual([linkCode("late"), linkCode("sam")]);
        for (const name of ["sam", "late"]) {
          expect(await answersTo(name)).toEqual(DELETED);
        }

        setClock(lastMoment + 1);
        if (jobRan) {
          await dailyJob();
          expect(await codes()).toEqual([null, null]);
        }
        for (const name of ["sam", "late"]) {
          expect(await answersTo(name)).toEqual(EXPIRED);
        }
        expect(await waitingFor(id)).toEqual([late, sam.email]);
        expect(await reads(sam, id)).toBe(true);

        mailIsBack();
        await runJob();
        expect(mailedTo()).toEqual([late, sam.email]);
        expect(await stored(id)).toBeNull();
        expect(await keptCodes("sam", "late")).toBe(0);
        for (const name of ["sam", "late"]) {
          expect(await answersTo(name)).toEqual(EXPIRED);
        }
        expect(sendInviteMock).not.toHaveBeenCalled();
      },
    );

    it("counts these 30 days from the deletion when the PDF went out late", async () => {
      const { id, lastMoment } = await deletedWhileMailIsDown();
      setClock(lastMoment - HOUR_MS);
      expect(await answersTo("late")).toEqual(DELETED);
      mailIsBack();
      await runJob();
      expect(await stored(id)).toBeNull();
      expect(await keptCodes("sam", "late")).toBe(2);

      setClock(lastMoment);
      expect(await answersTo("late")).toEqual(DELETED);
      setClock(lastMoment + 1);
      expect(await answersTo("late")).toEqual(EXPIRED);
    });

    it("keeps the link codes of a Rule nobody waits for, and of those nothing but the date", async () => {
      const old = new Date(Date.now() - DAY_MS);
      const id = await rule([
        invited(
          `unsent-${run}@example.org`,
          withLink("unsent", { sendingAt: old }),
        ),
        invited(`none-${run}@example.org`, { sendingAt: old }),
      ]);
      await press(id);
      expect(await stored(id)).toBeNull();
      expect(
        await prisma.deletedRuleInvite.findMany({
          where: { tokenHash: hashSessionToken(linkToken("unsent"), PEPPER) },
        }),
      ).toEqual([
        {
          tokenHash: hashSessionToken(linkToken("unsent"), PEPPER),
          deletedAt: expect.any(Date),
        },
      ]);
    });

    it("lets a waiting person delete their account, and finishes without them", async () => {
      sendCopyMock.mockRejectedValue(isDown());
      const id = await rule([invited(sam)]);
      await press(id);
      await untilTried();

      const res = await as(sam, () => pressDeleteAccount(sam));
      expect(res.status).toBe(200);
      expect(await stored(id)).toBeNull();
      expect(
        await prisma.ruleStakeholder.count({ where: { email: sam.email } }),
      ).toBe(0);
    });

    it("keeps a reader who changed their address", async () => {
      const release = holdMail();
      const id = await rule([invited(sam), invited(ida)]);
      const reader = { ...sam, email: await changeEmail(sam, "sam-new") };
      owner = { ...owner, email: await changeEmail(owner, "sam") };
      getSessionUserMock.mockResolvedValue(owner);

      expect((await press(id)).status).toBe(200);
      expect(await waitingFor(id)).toEqual([ida.email, sam.email].sort());
      expect(await reads(reader, id)).toBe(true);
      expect(await reads(owner, id)).toBe(false);

      await release(reader.email);
      await until(async () => expect(await reads(reader, id)).toBe(false));
      expect(await waitingFor(id)).toEqual([ida.email]);
      await release(ida.email);
      await untilGone(id);
      expect(mailedTo()).toEqual([ida.email, reader.email].sort());
    });

    it("keeps a waiting reader who changed their address when another account goes", async () => {
      sendCopyMock.mockRejectedValue(isDown());
      const id = await rule([invited(sam)]);
      const reader = { ...sam, email: await changeEmail(sam, "sam-new") };
      const other = { ...ida, email: await changeEmail(ida, "sam") };
      await press(id);
      await untilTried();

      const res = await as(other, () => pressDeleteAccount(other));
      expect(res.status).toBe(200);
      expect(await prisma.user.count({ where: { id: ida.id } })).toBe(0);
      expect(await waitingFor(id)).toEqual([sam.email]);
      expect(await reads(reader, id)).toBe(true);

      sendCopyMock.mockReset();
      sendCopyMock.mockResolvedValue(undefined);
      later(HOUR_MS);
      await runJob();
      expect(mailedTo()).toEqual([reader.email]);
      expect(await stored(id)).toBeNull();
    });

    it("mails the owner nothing, by login or by address", async () => {
      const own = `owner-new-${run}@example.org`;
      const id = await rule([invited(sam), invited(owner), invited(own)]);
      owner = { ...owner, email: await changeEmail(owner, "owner-new") };
      getSessionUserMock.mockResolvedValue(owner);

      await press(id);
      await untilGone(id);
      expect(mailedTo()).toEqual([sam.email]);
    });

    describe("while somebody else changes who is invited", () => {
      const TOKEN = "first-link-token";
      let reader: string;
      let stakeholderId: string;
      let id: string;

      beforeEach(async () => {
        reader = `reader-${run}@example.org`;
        id = await rule([
          invited(reader, {
            inviteTokenHash: hashSessionToken(`${TOKEN}-${run}`, PEPPER),
            inviteExpiresAt: new Date(Date.now() + DAY_MS),
          }),
        ]);
        stakeholderId = (await stored(id))!.stakeholders[0]!.id;
      });

      const onPerson = () => ({
        params: Promise.resolve({ id, stakeholderId }),
      });
      const peopleUrl = () => `/api/rules/${id}/stakeholders`;
      const requests = {
        remove: () =>
          REMOVE_PERSON(
            ask(`${peopleUrl()}/${stakeholderId}`, "DELETE"),
            onPerson(),
          ),
        add: () =>
          INVITE(
            ask(peopleUrl(), "POST", { email: `late-${run}@example.org` }),
            params(id),
          ),
        resend: () =>
          RESEND(
            ask(`${peopleUrl()}/${stakeholderId}/resend`, "POST"),
            onPerson(),
          ),
        newLink: () =>
          ASK_FOR_NEW_LINK(
            ask("/api/invites/rule-stakeholder/resend", "POST", {
              token: `${TOKEN}-${run}`,
              email: reader,
            }),
            undefined,
          ),
      };

      it.each([
        { change: "Remove", request: "remove", status: 404 },
        { change: "a new invitation", request: "add", status: 404 },
        { change: "a resend", request: "resend", status: 404 },
        // This page never says whether an address was invited.
        { change: "a new link", request: "newLink", status: 200 },
      ] as const)(
        "$change that read the Rule before changes nothing after",
        async ({ request, status }) => {
          const release = holdMail();
          const before = (await stored(id))!.stakeholders;
          const deletion = await holdDeletion((db) => remove(db, id));

          const answer = requests[request]();
          await deletion.commit(answer);

          expect((await answer).status).toBe(status);
          expect(sendInviteMock).not.toHaveBeenCalled();
          const kept = await stored(id);
          expect(kept?.deletingSince).not.toBeNull();
          expect(
            kept?.stakeholders.map((row) => ({
              ...row,
              copyTryAt: null,
              // Set to nothing with the account of whoever invited them.
              invitedByUserId: before[0]!.invitedByUserId,
            })),
          ).toEqual(before);

          await release(reader);
          await untilGone(id);
          expect(mailedTo()).toEqual([reader]);
        },
      );

      it("an acceptance that crosses it leaves the person waiting for their PDF", async () => {
        const release = holdMail();
        const deletion = await holdDeletion((db) => remove(db, id));
        people.push(reader);

        const answer = as(null, () =>
          ACCEPT(
            ask(
              `/api/invites/rule-stakeholder/verify?token=${TOKEN}-${run}`,
              "POST",
            ),
          ),
        );
        await deletion.commit(answer);

        const accepted = await answer;
        expect(accepted.status).toBe(303);
        expect(accepted.headers.get("location")).toContain(id);
        expect(await waitingFor(id)).toEqual([reader]);
        await release(reader);
        await untilGone(id);
        expect(mailedTo()).toEqual([reader]);
      });

      it.each(["remove", "add", "resend"] as const)(
        "never stands in the way of a request to %s, or the other way round",
        async (request) => {
          sendCopyMock.mockRejectedValue(isDown());
          for (let round = 0; round < 8; round += 1) {
            owner = await account(`owner-${request}-${round}`);
            getSessionUserMock.mockResolvedValue(owner);
            id = await rule([invited(reader), invited(sam)]);
            stakeholderId = (await stored(id))!.stakeholders.find(
              (row) => row.email === reader,
            )!.id;

            const [answer] = await Promise.all([
              requests[request](),
              remove(elsewhere, id),
            ]);

            expect(answer.ok || answer.status === 404).toBe(true);
            const left = await waitingFor(id);
            expect(left).toContain(sam.email);
            // Told "removed", they are gone. Told "not found", they wait.
            if (request === "remove") {
              expect(left?.includes(reader)).toBe(!answer.ok);
            } else {
              expect(left).toContain(reader);
            }
          }
        },
        20_000,
      );
    });

    describe("while invitations are still going out", () => {
      /** Finish with six people: five mails at once, the sixth waits. */
      async function finishAndHold() {
        const emails = Array.from(
          { length: 6 },
          (_, i) => `member-${i}-${run}@example.org`,
        );
        const held: { to: string; settle: (_err?: Error) => void }[] = [];
        sendInviteMock.mockImplementation(
          ({ to }: { to: string }) =>
            new Promise<void>((resolve, reject) => {
              held.push({
                to,
                settle: (err) => (err ? reject(err) : resolve()),
              });
            }),
        );
        const answer = FINISH(
          ask("/api/rules", "POST", {
            title,
            document: { sections: [] },
            stakeholderEmails: emails,
          }),
          undefined,
        );
        await until(async () => expect(held).toHaveLength(5));
        const { id } = await prisma.publishedRule.findFirstOrThrow({
          where: { title },
        });
        ruleIds.push(id);
        return { id, emails, held, answer };
      }

      /** Deletes, and waits until everyone on the list had their turn once. */
      async function removeAndTryAll(id: string) {
        let isOver = false;
        const watched = new Proxy(elsewhere, {
          get(db, key) {
            if (key !== "publishedRule") return Reflect.get(db, key);
            return new Proxy(db.publishedRule, {
              get(rules, method) {
                if (method !== "findMany") return Reflect.get(rules, method);
                return (args: Prisma.PublishedRuleFindManyArgs) => {
                  // The round of mails ends by looking for finished deletions.
                  if (args.where?.deletingSince) isOver = true;
                  return rules.findMany(args);
                };
              },
            });
          },
        });
        await remove(watched, id);
        await until(async () => expect(isOver).toBe(true));
      }

      it("those already handed over get the PDF too, and the rest get neither", async () => {
        const { id, emails, held, answer } = await finishAndHold();
        await removeAndTryAll(id);
        sendInviteMock.mockResolvedValue(undefined);
        for (const mail of held) mail.settle();
        expect((await answer).status).toBe(200);
        expect(sendInviteMock).toHaveBeenCalledTimes(5);

        const invitedNow = held.map((mail) => mail.to).sort();
        expect(invitedNow).toHaveLength(5);
        expect(await waitingFor(id)).toEqual(emails);
        expect(sendCopyMock).not.toHaveBeenCalled();

        later(HOUR_MS);
        await runJob();
        expect(mailedTo()).toEqual(invitedNow);
        expect(await stored(id)).toBeNull();
      });

      it("one that fails gets no PDF and holds nothing up", async () => {
        const { id, held, answer } = await finishAndHold();
        await removeAndTryAll(id);
        sendInviteMock.mockResolvedValue(undefined);
        const [failing, ...others] = held;
        failing!.settle(isRefused());
        for (const mail of others) mail.settle();
        await answer;
        expect(sendInviteMock).toHaveBeenCalledTimes(5);
        expect(await waitingFor(id)).toHaveLength(6);

        later(HOUR_MS);
        await runJob();
        expect(mailedTo()).toEqual(others.map((mail) => mail.to).sort());
        expect(await stored(id)).toBeNull();
      });

      it("a resend that has not started leaves the person their PDF", async () => {
        const reader = `reader-${run}@example.org`;
        const id = await rule([invited(reader)]);
        const { id: stakeholderId } = (await stored(id))!.stakeholders[0]!;
        // The row is marked for the new mail, then the Rule is deleted.
        const client = prisma as unknown as Record<string, Write>;
        const real = client.$transaction!.bind(client);
        let calls = 0;
        client.$transaction = async (...args) => {
          calls += 1;
          if (calls === 2) {
            client.$transaction = real;
            await remove(elsewhere, id);
          }
          return real(...args);
        };
        const res = await RESEND(
          ask(`/api/rules/${id}/stakeholders/${stakeholderId}/resend`, "POST"),
          { params: Promise.resolve({ id, stakeholderId }) },
        ).finally(() => {
          client.$transaction = real;
        });

        expect(res.status).toBe(404);
        expect(sendInviteMock).not.toHaveBeenCalled();
        await untilGone(id);
        expect(mailedTo()).toEqual([reader]);
      });
    });

    it("mails the PDF to the address an account has now", async () => {
      sendCopyMock.mockRejectedValue(isDown());
      const id = await rule([invited(sam)]);
      await press(id);
      await untilTried();

      const email = `sam-new-${run}@example.org`;
      people.push(email);
      await prisma.user.update({ where: { id: sam.id }, data: { email } });
      sendCopyMock.mockReset();
      sendCopyMock.mockResolvedValue(undefined);
      later(HOUR_MS);
      await runJob();

      expect(mailedTo()).toEqual([email]);
      expect(await stored(id)).toBeNull();
    });

    describe("when an account changes while the mails go out", () => {
      /** One person whose mail is on its way, so `rest` has to wait. */
      async function mailTheFirst(rest: ReturnType<typeof invited>[]) {
        const first = `first-${run}@example.org`;
        const release = holdMail();
        const id = await rule([invited(first), ...rest]);
        await press(id);
        await until(async () => expect(sendCopyMock).toHaveBeenCalledTimes(1));
        expect(mailedTo()).toEqual([first]);
        sendCopyMock.mockResolvedValue(undefined);
        return { id, first, release: () => release(first) };
      }

      it("mails only the new address of a person whose turn comes later", async () => {
        const { id, first, release } = await mailTheFirst([invited(sam)]);
        const email = await changeEmail(sam, "sam-new");
        await release();
        await untilGone(id);
        expect(mailedTo()).toEqual([first, email].sort());
      });

      it("mails nobody who deletes their account before their turn", async () => {
        const { id, first, release } = await mailTheFirst([invited(sam)]);
        const res = await as(sam, () => pressDeleteAccount(sam));
        expect(res.status).toBe(200);
        await release();
        await untilGone(id);
        expect(mailedTo()).toEqual([first]);
      });

      it("mails nothing to someone who is owed no PDF, and their link still says why", async () => {
        const { id, first, release } = await mailTheFirst([
          invited(
            sam.email,
            withLink("sam", { sendingAt: new Date(Date.now() - DAY_MS) }),
          ),
        ]);
        await changeEmail(sam, "sam-new");
        await release();
        await untilGone(id);
        expect(mailedTo()).toEqual([first]);
        expect(await saysDeleted("sam")).toBe(true);
      });

      it("mails once when two people on the list become the same one", async () => {
        const both = `both-${run}@example.org`;
        const { id, first, release } = await mailTheFirst([
          invited(sam),
          invited(both),
        ]);
        await changeEmail(sam, "both");
        await release();
        await untilGone(id);
        expect(mailedTo()).toEqual([first, both].sort());
      });

      it("mails once when a person takes an address that is being mailed", async () => {
        const { id, first, release } = await mailTheFirst([invited(sam)]);
        await changeEmail(sam, "first");
        await release();
        await untilGone(id);
        expect(mailedTo()).toEqual([first]);
      });

      it("mails the new address too when the old one was being mailed", async () => {
        const release = holdMail();
        const id = await rule([invited(sam)]);
        await press(id);
        await until(async () => expect(sendCopyMock).toHaveBeenCalledTimes(1));
        const email = await changeEmail(sam, "sam-new");
        await release(sam.email);
        // The first mail is settled when its link's end is stored.
        await until(async () => {
          const copy = await prisma.deletedRuleCopy.findUniqueOrThrow({
            where: { ruleId: id },
          });
          expect(copy.expiresAt.getTime()).toBeGreaterThan(Date.now());
        });
        expect(await reads({ ...sam, email }, id)).toBe(true);

        sendCopyMock.mockResolvedValue(undefined);
        await runJob();
        expect(mailedTo()).toEqual([sam.email, email].sort());
        expect(await stored(id)).toBeNull();
      });

      it("counts no refusal of the old address against the new one", async () => {
        const refusal = async () => {
          const [row] = (await stored(id))!.stakeholders;
          return [row!.copyTries, row!.copyRefusedSince !== null];
        };
        sendCopyMock.mockRejectedValue(isRefused());
        const id = await rule([invited(sam)]);
        await press(id);
        for (let day = 0; day < 5; day += 1) {
          await untilIdle();
          later(DAY_MS);
          await runJob();
        }
        expect(await refusal()).toEqual([6, true]);

        // Changed while the old address is asked once more.
        let refuse!: (_err: Error) => void;
        sendCopyMock.mockReset();
        sendCopyMock.mockImplementationOnce(
          () => new Promise((_, reject) => (refuse = reject)),
        );
        later(DAY_MS);
        const job = sendDueDeletedRuleCopies(prisma);
        await until(async () => expect(sendCopyMock).toHaveBeenCalledTimes(1));
        const email = await changeEmail(sam, "sam-new");
        refuse(isRefused());
        await job;
        expect(await refusal()).toEqual([0, false]);

        // The new address does not wait out the old one's day.
        sendCopyMock.mockResolvedValue(undefined);
        await sendDueDeletedRuleCopies(prisma);
        expect(mailedTo()).toEqual([sam.email, email].sort());
        expect(await stored(id)).toBeNull();
      });
    });

    it("sends the owner no print follow-up that was about to go out", async () => {
      vi.stubEnv("RULE_FOLLOW_UP_ENABLED", "true");
      sendCopyMock.mockRejectedValue(isDown());
      const id = await rule([invited(sam)], {
        createdAt: new Date(Date.now() - 3 * DAY_MS),
      });
      let reads = 0;
      // The job has read the Rule when the deletion comes.
      const reading = new Proxy(prisma, {
        get(db, key) {
          if (key !== "publishedRule") return Reflect.get(db, key);
          return new Proxy(db.publishedRule, {
            get(rules, method) {
              if (method !== "findMany") return Reflect.get(rules, method);
              return async (args: Prisma.PublishedRuleFindManyArgs) => {
                const rows = await rules.findMany({
                  ...args,
                  where: { AND: [args.where!, { id }] },
                });
                expect(rows).toHaveLength(1);
                reads += 1;
                await press(id);
                await untilTried();
                return rows;
              };
            },
          });
        },
      });
      await sendDueRuleFollowUpEmails(reading);
      expect(reads).toBe(1);
      expect(sendFollowUpMock).not.toHaveBeenCalled();
    });

    it("ends each link 30 days after its own mail, whatever happens to the others", async () => {
      const slow = `slow-${run}@example.org`;
      const refused = `gone-${run}@example.org`;
      const takes = new Set([sam.email]);
      sendCopyMock.mockImplementation(async ({ to }: { to: string }) => {
        if (!takes.has(to)) throw isRefused();
      });
      const linkOf = (to: string): string =>
        sendCopyMock.mock.calls.filter(([mail]) => mail.to === to).at(-1)![0]
          .pdfUrl;
      const opens = async (url: string) => (await openCopy(url)).status === 200;
      const kept = async () => {
        let count = -1;
        await rolledBack(prisma, async (db) => {
          await prune(db);
          count = await db.deletedRuleCopy.count({ where: { ruleId: id } });
        });
        return count === 1;
      };
      const daysLater = async (days: number) => {
        for (let day = 0; day < days; day += 1) {
          later(DAY_MS);
          await runJob();
        }
      };

      const id = await rule([invited(sam), invited(slow), invited(refused)]);
      await press(id);
      await until(async () =>
        expect(await waitingFor(id)).toEqual([refused, slow]),
      );
      const samsLink = linkOf(sam.email);

      await untilIdle();
      await daysLater(10);
      takes.add(slow);
      await daysLater(1);
      expect(await waitingFor(id)).toEqual([refused]);
      const slowLink = linkOf(slow);
      expect(await opens(samsLink)).toBe(true);

      await daysLater(18);
      expect(await opens(samsLink)).toBe(true);
      expect(await waitingFor(id)).toEqual([refused]);
      // Day 31. The refused address got no more tries from day 30.
      await daysLater(2);
      expect(await stored(id)).toBeNull();
      expect(
        sendCopyMock.mock.calls.filter(([mail]) => mail.to === refused).length,
      ).toBeGreaterThan(25);
      expect(await opens(samsLink)).toBe(false);
      expect(await opens(slowLink)).toBe(true);
      expect(await kept()).toBe(true);
      const moved = new URL(samsLink);
      moved.searchParams.set(
        "until",
        new URL(slowLink).searchParams.get("until")!,
      );
      expect(await opens(moved.href)).toBe(false);

      await daysLater(9);
      expect(await opens(slowLink)).toBe(true);
      expect(await kept()).toBe(true);
      later(DAY_MS + HOUR_MS);
      expect(await opens(slowLink)).toBe(false);
      expect(await kept()).toBe(false);
    });
  });

  it("mails every word of a Rule in other scripts and of an agreement longer than a page", async () => {
    // With jsdom's own byte types pdfkit writes its compressed parts as text,
    // and nothing can read them back.
    vi.stubGlobal("ArrayBuffer", Buffer.alloc(0).buffer.constructor);
    vi.stubGlobal("Uint8Array", Object.getPrototypeOf(Buffer));
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });
    const name = `Κήπος της οδού Ελιάς ${run}`;
    const last = "Αυτή είναι η τελευταία γραμμή.";
    const long = [
      ...Array.from(
        { length: 120 },
        (_, index) => `Step ${index + 1}: anyone may ask before we decide.`,
      ),
      last,
    ].join(" ");
    const entries = [
      { title: "Φροντίδα", body: "Φροντίζουμε ο ένας τον άλλον κάθε Κυριακή." },
      { title: "الرعاية", body: "نعتني ببعضنا البعض في كل اجتماع." },
      { title: "Hearing", body: long },
    ];
    const id = await rule([invited(sam)], {
      title: name,
      document: { sections: [{ categoryName: "Values", entries }] },
      agreementRecordedAt: new Date(),
      agreementChanged: true,
    });

    expect((await pressDelete(id)).status).toBe(200);
    await untilGone(id);

    const [mail] = sendCopyMock.mock.calls[0]!;
    const pdf = Buffer.from(mail.pdf.content);
    const pages = pdfWords(pdf);
    const words = pages.join(" ");
    expect(words).toContain(name);
    expect(words).toContain("Agreed. Changed since then.");
    for (const { title: heading, body } of entries) {
      expect(words).toContain(`${heading} ${body}`);
    }
    expect(pages.length).toBeGreaterThan(1);
    expect(pages[0]).not.toContain(last);
    // Its words would read right even with boxes drawn in place of the letters.
    expect(pdf.toString("latin1")).toMatch(
      /\/FontName \/[A-Z]{6}\+NotoSansArabic/,
    );

    const linked = await openCopy(mail.pdfUrl);
    expect(linked.status).toBe(200);
    expect(Buffer.from(await linked.arrayBuffer())).toEqual(pdf);
  });

  it("tells nothing to someone the owner took off the list, or whose Rule is still there", async () => {
    const id = await rule([
      invited(`removed-${run}@example.org`, withLink("removed")),
      invited(sam, withLink("sam")),
    ]);
    const { stakeholders } = (await stored(id))!;
    const removed = stakeholders.find((row) => row.email !== sam.email)!;
    await REMOVE_PERSON(
      ask(`/api/rules/${id}/stakeholders/${removed.id}`, "DELETE"),
      { params: Promise.resolve({ id, stakeholderId: removed.id }) },
    );
    expect(await saysDeleted("sam")).toBe(false);

    await pressDelete(id);
    await untilGone(id);

    expect(await saysDeleted("removed")).toBe(false);
    expect(await saysDeleted("sam")).toBe(true);
  });

  it("forgets a link code 30 days after the Rule was deleted", async () => {
    const id = await rule([invited(sam, withLink("sam"))]);
    await pressDelete(id);
    await untilGone(id);
    const where = {
      tokenHash: hashSessionToken(linkToken("sam"), PEPPER),
    };
    const { deletedAt } = await prisma.deletedRuleInvite.findUniqueOrThrow({
      where,
    });
    const last = deletedAt.getTime() + 30 * DAY_MS;
    for (const [at, left] of [
      [last, 1],
      [last + 1, 0],
    ] as const) {
      await rolledBack(prisma, async (db) => {
        await prune(db, new Date(at));
        expect(await db.deletedRuleInvite.count({ where })).toBe(left);
      });
    }
  });

  it("takes the old link codes of people who still wait in the daily job, and nothing else", async () => {
    sendCopyMock.mockRejectedValue(isDown());
    const there = await rule([
      invited(`late-${run}@example.org`, withLink("late")),
    ]);
    const id = await rule([invited(sam, withLink("sam"))]);
    await pressDelete(id);
    await untilTried();
    const [waiting, untouched] = [await stored(id), await stored(there)];
    const lastMoment = waiting!.deletingSince!.getTime() + 30 * DAY_MS;

    for (const [at, code] of [
      [lastMoment, linkCode("sam")],
      [lastMoment + 1, null],
    ] as const) {
      await rolledBack(prisma, async (db) => {
        await prune(db, new Date(at));
        const now = (ruleId: string) =>
          db.publishedRule.findUnique({
            where: { id: ruleId },
            include: { stakeholders: true },
          });
        expect(await now(id)).toEqual({
          ...waiting,
          stakeholders: [
            { ...waiting!.stakeholders[0], inviteTokenHash: code },
          ],
        });
        expect(await now(there)).toEqual(untouched);
        expect(await db.deletedRuleCopy.count({ where: { ruleId: id } })).toBe(
          1,
        );
      });
    }
  });

  it("waits with the old link codes for whoever is changing the same list", async () => {
    sendCopyMock.mockRejectedValue(isDown());
    const names = ["sam", "late", "unsent"];
    const id = await rule(
      names.map((name) =>
        invited(`${name}-${run}@example.org`, withLink(name)),
      ),
    );
    await pressDelete(id);
    await untilTried();
    later(31 * DAY_MS);

    let job: Promise<number> | undefined;
    await elsewhere.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT "id" FROM "PublishedRule" WHERE "id" = ${id} FOR UPDATE`;
      const [own] = await tx.$queryRaw<
        { pid: number }[]
      >`SELECT pg_backend_pid() AS pid`;
      const change = (name: string) =>
        tx.ruleStakeholder.updateMany({
          where: { inviteTokenHash: linkCode(name) },
          data: { copyTries: 7 },
        });
      await change("late");
      job = forgetOldInviteCodes(prisma, new Date());
      job.catch(() => {});
      await standsStillBehind(own!.pid);
      // Whichever of them the job took first would now hold this one up.
      await change("sam");
      await change("unsent");
    }, RULE_LOCK_TRANSACTION);
    await job;

    expect(
      (await stored(id))!.stakeholders.map((row) => [
        row.copyTries,
        row.inviteTokenHash,
      ]),
    ).toEqual([
      [7, null],
      [7, null],
      [7, null],
    ]);
  });

  it("gives access up to an hour longer when the row outlives its mail", async () => {
    const id = await rule([invited(sam)]);
    let failures = 0;
    const failing = new Proxy(prisma, {
      get(db, key) {
        if (key !== "$transaction") return Reflect.get(db, key);
        return async (...args: Parameters<typeof prisma.$transaction>) => {
          if (sendCopyMock.mock.calls.length === 0) {
            return db.$transaction(...args);
          }
          failures += 1;
          throw new Error("the database stopped");
        };
      },
    });
    await deleteFinishedRule(failing, { ruleId: id, origin: ORIGIN });
    await until(async () => expect(failures).toBe(3));
    expect(await reads(sam, id)).toBe(true);

    later(HOUR_MS);
    await runJob();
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

  it("takes the address an account has now off other people's lists", async () => {
    sendCopyMock.mockRejectedValue(isDown());
    const both = `both-${run}@example.org`;
    const id = await rule([invited(both)]);
    await pressDelete(id);
    await untilTried();

    await deleteAccount(
      beforeLock(async (attempt) => {
        if (attempt === 1) await changeEmail(sam, "both");
      }),
      { userId: sam.id, origin: ORIGIN },
    );
    expect(await prisma.ruleStakeholder.count({ where: { email: both } })).toBe(
      0,
    );
    expect(await stored(id)).toBeNull();
  });

  it("changes nothing when the PDF of one Rule cannot be made", async () => {
    exportFault.title = title;
    const id = await rule([invited(sam)]);
    const logo = await picture(id);
    const before = await stored(id);

    expect((await pressDelete(id)).status).toBe(500);

    expect(await stored(id)).toEqual(before);
    expect(await reads(owner, id)).toBe(true);
    expect(await sees(sam, logo)).toBe(true);
    expect(await prisma.deletedRuleCopy.count({ where: { ruleId: id } })).toBe(
      0,
    );
    expect(sendCopyMock).not.toHaveBeenCalled();
  });

  describe("while another process makes a PDF", () => {
    const { waitMs } = PDF_LIMITS;
    let other: Awaited<ReturnType<typeof holdPdfLock>>;
    const download = (id: string) =>
      DOWNLOAD(ask(`/api/rules/${id}/export/pdf`), {
        params: Promise.resolve({ id, format: "pdf" }),
      });

    beforeEach(async () => {
      other = await holdPdfLock(elsewhere);
    });

    afterEach(async () => {
      PDF_LIMITS.waitMs = waitMs;
      await other.release();
    });

    it("keeps nothing from others until its turn, and then takes the Rule as it is", async () => {
      const id = await rule([invited(sam)]);
      const deletion = pressDelete(id);
      await untilPdfLockIsWaitedFor(prisma);

      // Everything a deletion locks.
      await prisma.$transaction(async (tx) => {
        await tx.$executeRaw`SET LOCAL lock_timeout = '1s'`;
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(3)`;
        for (const { id: person } of [owner, sam]) {
          await tx.$executeRaw`
            SELECT pg_advisory_xact_lock(hashtextextended(${person}, 0))`;
        }
        await tx.$executeRaw`
          SELECT "id" FROM "RuleStakeholder" WHERE "ruleId" = ${id} FOR UPDATE`;
        await tx.publishedRule.update({
          where: { id },
          data: { title: `Edited ${run}` },
        });
      });
      expect(await stored(id)).toMatchObject({ deletingSince: null });

      await other.release();
      expect((await deletion).status).toBe(200);
      await untilGone(id);
      expect(
        sendCopyMock.mock.calls.map(([mail]) => mail.communityName),
      ).toEqual([`Edited ${run}`]);
    });

    it("changes nothing after too long a wait, and can be asked again", async () => {
      const id = await rule([invited(sam)]);
      const before = await stored(id);
      PDF_LIMITS.waitMs = 300;
      expect((await pressDelete(id)).status).toBe(500);
      expect((await download(id)).status).toBe(500);
      expect(await stored(id)).toEqual(before);
      expect(sendCopyMock).not.toHaveBeenCalled();

      await other.release();
      expect((await download(id)).status).toBe(200);
      expect((await pressDelete(id)).status).toBe(200);
      await untilGone(id);
      expect(mailedTo()).toEqual([sam.email]);
    });

    it("downloads no Rule that was deleted meanwhile", async () => {
      const id = await rule([]);
      const answer = download(id);
      await untilPdfLockIsWaitedFor(prisma);
      expect((await pressDelete(id)).status).toBe(200);

      await other.release();
      expect((await answer).status).toBe(404);
    });
  });

  it("deletes neither account when the page shows another one than the login", async () => {
    const theirs = await rule([invited(ida)]);
    const sams = await rule([invited(ida)], { userId: sam.id });
    const accounts = () =>
      prisma.user.findMany({
        where: { id: { in: [owner.id, sam.id] } },
        orderBy: { id: "asc" },
      });
    const before = [await accounts(), await stored(theirs), await stored(sams)];
    expect(before[0]).toHaveLength(2);

    expect((await as(sam, () => pressDeleteAccount(owner))).status).toBe(409);
    expect((await as(owner, () => pressDeleteAccount(sam))).status).toBe(409);

    expect([
      await accounts(),
      await stored(theirs),
      await stored(sams),
    ]).toEqual(before);
    expect(sendCopyMock).not.toHaveBeenCalled();
  });

  it("deletes an account at once and tries a PDF that cannot be made again", async () => {
    exportFault.title = "Fern Hall";
    const bad = await rule([invited(ida)], { title: "Fern Hall" });
    const good = await rule([invited(sam)]);

    expect((await pressDeleteAccount()).status).toBe(200);

    expect(await prisma.user.count({ where: { id: owner.id } })).toBe(0);
    await untilGone(good);
    expect(mailedTo()).toEqual([sam.email]);
    expect(await reads(owner, bad)).toBe(false);
    expect(await reads(ida, bad)).toBe(true);

    // The first repeat is after an hour, the second two hours later.
    later(HOUR_MS);
    expect(await runJob()).toMatchObject({
      pdfsFailed: 1,
      needsAttention: true,
    });
    exportFault.title = null;
    later(HOUR_MS);
    expect(await runJob()).toMatchObject({ pdfsMade: 0, pdfsFailed: 0 });
    expect(await reads(ida, bad)).toBe(true);
    later(HOUR_MS);
    expect(await runJob()).toMatchObject({ pdfsMade: 1, sent: 1 });
    expect(mailedTo()).toEqual([sam.email, ida.email].sort());
    expect(await stored(bad)).toBeNull();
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
      await untilTried();
      return id;
    }

    it("an old guest Rule", async () => {
      const id = await waitingRule();
      const guest = await rule([], { userId: null, createdAt: old });
      await rolledBack(prisma, async (db) => {
        await prune(db);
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
      await rolledBack(prisma, async (db) => {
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
      await untilTried();

      expect(await listed()).toBe(false);
      expect(await counted()).not.toBe(before);
      expect(await reads(null, id)).toBe(false);
      expect(await stored(id)).toMatchObject({
        visibility: "private",
        shareSlug: null,
        userId: null,
        followUpEmailSentAt: expect.any(Date),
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
      send: (id: string) =>
        EDIT_SHARE(
          ask(`/api/rules/${id}/share`, "PATCH", {
            visibility: "shared_by_link",
            communityAgreed: true,
          }),
          params(id),
        ),
    },
  ])("refuses $change that was already on its way", async ({ send }) => {
    sendCopyMock.mockRejectedValue(isDown());
    const id = await rule([invited(sam)]);
    // The request has read the Rule. It is deleted just before the write.
    const client = prisma as unknown as Record<string, Write>;
    const real = client.$transaction!.bind(client);
    client.$transaction = async (...args) => {
      client.$transaction = real;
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
