import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

const PEPPER = "test-pepper-16chars";
const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";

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

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => true,
  getSessionPepper: () => PEPPER,
}));

const browser = vi.hoisted(() => ({
  session: undefined as string | undefined,
}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === "cr_session" && browser.session
        ? { value: browser.session }
        : undefined,
    set: () => undefined,
  }),
}));

const mails = vi.hoisted(() => ({ link: vi.fn(), notice: vi.fn() }));
vi.mock("../../lib/server/mail", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/server/mail")>()),
  sendEmailChangeEmail: mails.link,
  sendEmailChangeNoticeToCurrentAddress: mails.notice,
}));

import { deleteAccount } from "../../lib/server/accountDeletion";
import { prisma } from "../../lib/server/db";
import { hashSessionToken } from "../../lib/server/hash";
import { draftQuestionForLoginLink } from "../../lib/server/loginLinkDraft";
import {
  GET as LOAD_LOGIN_LINK,
  POST as OPEN_LOGIN_LINK,
} from "../../app/api/auth/magic-link/verify/route";
import { POST as REQUEST_EMAIL_CHANGE } from "../../app/api/user/email-change/request/route";
import { POST as OPEN_EMAIL_CHANGE_LINK } from "../../app/api/user/email-change/verify/route";

/**
 * Mocks cannot show that a failed save gives the link back, so these run
 * against Postgres. They add a trigger to a shared table: use a throwaway
 * database. Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("Emailed links on Postgres", () => {
  const suffix = randomUUID().slice(0, 8);
  const email = `guest-${suffix}@example.org`;
  const newEmail = `new-${suffix}@example.org`;
  const userId = `user-${suffix}`;
  const fault = `test_fault_${suffix}`;
  const draft = { title: "QA Tenants Union", currentStep: "community-size" };

  async function failWrites(table: string, event: string, condition: string) {
    await onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
      await tx.$executeRawUnsafe(
        `CREATE FUNCTION ${fault}() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'injected failure'; END $$`,
      );
      await tx.$executeRawUnsafe(
        `CREATE TRIGGER ${fault} BEFORE ${event} ON "${table}" FOR EACH ROW WHEN (${condition}) EXECUTE FUNCTION ${fault}()`,
      );
    });
  }

  const dropFault = (tx: Prisma.TransactionClient) =>
    tx.$executeRawUnsafe(`DROP FUNCTION IF EXISTS ${fault}() CASCADE`);

  const allowWrites = () => onThrowawayDatabase(prisma, databaseUrl, dropFault);

  function post(
    handler: typeof OPEN_LOGIN_LINK,
    path: string,
    token: string,
    fields: Record<string, string> = {},
  ) {
    const body = new FormData();
    body.set("token", token);
    for (const [name, value] of Object.entries(fields)) body.set(name, value);
    return handler(
      new NextRequest(`https://x.test${path}`, { method: "POST", body }),
    );
  }

  /** The save a link names must be the one the account holds. */
  async function openLoginLink(token: string, choice?: Record<string, string>) {
    const res = await post(
      OPEN_LOGIN_LINK,
      "/api/auth/magic-link/verify",
      token,
      choice,
    );
    const [path, revision] = (res.headers.get("location") ?? "").split(
      "&draftRevision=",
    );
    if (revision) {
      const draft = await prisma.ruleDraft.findUnique({ where: { userId } });
      expect(decodeURIComponent(revision)).toBe(draft?.updatedAt.toISOString());
    }
    return path;
  }

  const openEmailChangeLink = async (token: string) =>
    (
      await post(OPEN_EMAIL_CHANGE_LINK, "/api/user/email-change/verify", token)
    ).headers.get("location");

  async function loginLink() {
    const token = `login-${randomUUID()}`;
    await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.magicLinkToken.create({
        data: {
          email,
          tokenHash: hashSessionToken(token, PEPPER),
          expiresAt: new Date(Date.now() + 60_000),
          nextPath: "/create/review?syncDraft=1",
          draftPayload: draft,
        },
      }),
    );
    return token;
  }

  async function emailChangeLink() {
    const token = `change-${randomUUID()}`;
    await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.emailChangeToken.create({
        data: {
          userId,
          newEmail,
          tokenHash: hashSessionToken(token, PEPPER),
          expiresAt: new Date(Date.now() + 60_000),
        },
      }),
    );
    return token;
  }

  beforeAll(async () => {
    await onThrowawayDatabase(prisma, databaseUrl, async () => {});
  });

  beforeEach(async ({ onTestFinished }) => {
    await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.user.create({ data: { id: userId, email } }),
    );

    onTestFinished(() =>
      onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
        await dropFault(tx);
        await tx.magicLinkToken.deleteMany({ where: { email } });
        await tx.user.deleteMany({
          where: { email: { in: [email, newEmail] } },
        });
      }),
    );
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("moves a guest draft into the account once, on whichever request wins", async () => {
    const token = await loginLink();

    const destinations = await Promise.all([
      openLoginLink(token),
      openLoginLink(token),
    ]);

    expect(destinations.sort()).toEqual([
      "https://x.test/create/review?syncDraft=1",
      "https://x.test/login?error=invalid_link",
    ]);
    const drafts = await prisma.ruleDraft.findMany({ where: { userId } });
    expect(drafts.map((row) => row.payload)).toEqual([draft]);
  });

  it("keeps the login link when the guest draft cannot be saved", async () => {
    const token = await loginLink();
    await failWrites(
      "RuleDraft",
      "INSERT OR UPDATE",
      `NEW."userId" = '${userId}'`,
    );

    expect(await openLoginLink(token)).toBe("https://x.test/login?error=server");
    expect(await prisma.ruleDraft.count({ where: { userId } })).toBe(0);

    await allowWrites();
    expect(await openLoginLink(token)).toBe(
      "https://x.test/create/review?syncDraft=1",
    );
    expect(await prisma.ruleDraft.count({ where: { userId } })).toBe(1);
  });

  describe("when the account already has another draft", () => {
    const saved = { title: "Mill Lane Tenants", currentStep: "community-name" };

    const accountDraft = () =>
      prisma.ruleDraft.findUniqueOrThrow({ where: { userId } });
    const links = () => prisma.magicLinkToken.count({ where: { email } });
    const sessions = () => prisma.session.count({ where: { userId } });
    const confirmPage = (token: string) =>
      `https://x.test/login/confirm?token=${token}`;

    beforeEach(async () => {
      await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
        tx.ruleDraft.create({ data: { userId, payload: saved } }),
      );
    });

    it("spends and deletes nothing until a choice is made", async () => {
      const token = await loginLink();
      const before = await accountDraft();

      for (let load = 0; load < 2; load += 1) {
        await LOAD_LOGIN_LINK(
          new NextRequest(
            `https://x.test/api/auth/magic-link/verify?token=${token}`,
          ),
        );
        expect(await draftQuestionForLoginLink(token)).toBe(
          before.updatedAt.toISOString(),
        );
      }
      expect(await openLoginLink(token)).toBe(confirmPage(token));

      expect(await accountDraft()).toEqual(before);
      expect(await links()).toBe(1);
      expect(await sessions()).toBe(0);
    });

    it("keeps the account's draft and spends the link", async () => {
      const token = await loginLink();
      const before = await accountDraft();
      const revision = before.updatedAt.toISOString();

      expect(await openLoginLink(token, { draft: "keep", revision })).toBe(
        "https://x.test/profile",
      );

      expect(await accountDraft()).toEqual(before);
      expect(await links()).toBe(0);
      expect(await sessions()).toBe(1);
    });

    it("puts the link's draft in place of the account's", async () => {
      const token = await loginLink();
      const revision = (await accountDraft()).updatedAt.toISOString();

      expect(await openLoginLink(token, { draft: "replace", revision })).toBe(
        "https://x.test/create/review?syncDraft=1",
      );

      expect((await accountDraft()).payload).toEqual(draft);
      expect(await links()).toBe(0);
    });

    it.each(["keep", "replace"])(
      "asks again when the draft was saved after the page opened (%s)",
      async (choice) => {
        const token = await loginLink();
        const revision = (await draftQuestionForLoginLink(token)) ?? "";
        const later = { ...saved, title: "Mill Lane Tenants Union" };
        await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
          tx.ruleDraft.update({
            where: { userId },
            data: { payload: later },
          }),
        );

        expect(await openLoginLink(token, { draft: choice, revision })).toBe(
          confirmPage(token),
        );

        expect((await accountDraft()).payload).toEqual(later);
        expect(await links()).toBe(1);
        const shown = await draftQuestionForLoginLink(token);
        expect(shown).not.toBe(revision);
        expect(shown).toBe((await accountDraft()).updatedAt.toISOString());
        expect(
          await openLoginLink(token, { draft: "keep", revision: shown! }),
        ).toBe("https://x.test/profile");
        expect((await accountDraft()).payload).toEqual(later);
      },
    );

    const goneStates: [
      string,
      (_tx: Prisma.TransactionClient) => Promise<unknown>,
    ][] = [
      ["deleted", (tx) => tx.ruleDraft.delete({ where: { userId } })],
      [
        "emptied",
        (tx) =>
          tx.ruleDraft.update({
            where: { userId },
            data: { payload: { currentStep: "review" } },
          }),
      ],
    ];
    it.each(
      goneStates.flatMap(([how, change]) =>
        ["keep", "replace"].map((choice) => ({ how, change, choice })),
      ),
    )(
      "brings no draft in when the account's was $how after the page opened ($choice)",
      async ({ change, choice }) => {
        const token = await loginLink();
        const revision = (await draftQuestionForLoginLink(token)) ?? "";
        await onThrowawayDatabase(prisma, databaseUrl, change);
        const left = await prisma.ruleDraft.findMany({ where: { userId } });

        expect(await openLoginLink(token, { draft: choice, revision })).toBe(
          `${confirmPage(token)}&draft=gone`,
        );

        expect(await prisma.ruleDraft.findMany({ where: { userId } })).toEqual(
          left,
        );
        expect(await links()).toBe(1);
        expect(await sessions()).toBe(0);

        // The page has nothing to ask now, so its one button is the consent.
        expect(await draftQuestionForLoginLink(token)).toBeNull();
        expect(await openLoginLink(token)).toBe(
          "https://x.test/create/review?syncDraft=1",
        );
        expect((await accountDraft()).payload).toEqual(draft);
        expect(await links()).toBe(0);
        expect(await sessions()).toBe(1);
      },
    );

    it("takes one of two different choices sent at once", async () => {
      const token = await loginLink();
      const revision = (await accountDraft()).updatedAt.toISOString();

      const [kept, replaced] = await Promise.all([
        openLoginLink(token, { draft: "keep", revision }),
        openLoginLink(token, { draft: "replace", revision }),
      ]);

      const wasKept = kept === "https://x.test/profile";
      expect(wasKept ? replaced : kept).toBe(
        "https://x.test/login?error=invalid_link",
      );
      expect((await accountDraft()).payload).toEqual(wasKept ? saved : draft);
    });
  });

  it("asks nothing when the account has no draft, or none the link would change", async () => {
    const token = await loginLink();
    expect(await draftQuestionForLoginLink(token)).toBeNull();
    await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
      tx.ruleDraft.create({ data: { userId, payload: draft } }),
    );
    expect(await draftQuestionForLoginLink(token)).toBeNull();
    expect(await draftQuestionForLoginLink(`login-${randomUUID()}`)).toBeNull();
  });

  describe("when the account is deleted", () => {
    const expiredPage = "https://x.test/login?error=invalid_link";
    const remove = () =>
      deleteAccount(prisma, { userId, origin: "https://x.test" });
    const left = async () => ({
      accounts: await prisma.user.count({ where: { email } }),
      links: await prisma.magicLinkToken.count({ where: { email } }),
      drafts: await prisma.ruleDraft.count({ where: { user: { email } } }),
    });
    const nothing = { accounts: 0, links: 0, drafts: 0 };

    /** Waits until so many others stand in line behind this transaction. */
    async function untilWaiting(tx: Prisma.TransactionClient, count: number) {
      const [{ pid }] = await tx.$queryRaw<{ pid: number }[]>`
        SELECT pg_backend_pid() AS pid`;
      await vi.waitFor(async () => {
        const [{ waiting }] = await prisma.$queryRaw<{ waiting: number }[]>`
          WITH RECURSIVE line(pid) AS (
            SELECT ${pid}::int
            UNION
            SELECT other.pid FROM pg_stat_activity AS other
            JOIN line ON line.pid = ANY(pg_blocking_pids(other.pid)))
          SELECT count(*)::int - 1 AS waiting FROM line`;
        expect(waiting).toBe(count);
      }, 4000);
    }

    it("takes its unused login links and their drafts along", async () => {
      const tokens = [await loginLink(), await loginLink()];
      const neighbor = `login-${randomUUID()}`;
      const neighborEmail = `neighbor-${suffix}@example.org`;
      await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
        tx.magicLinkToken.create({
          data: {
            email: neighborEmail,
            tokenHash: hashSessionToken(neighbor, PEPPER),
            expiresAt: new Date(Date.now() + 60_000),
          },
        }),
      );

      await remove();

      expect(await left()).toEqual(nothing);
      for (const token of tokens) {
        expect(await openLoginLink(token)).toBe(expiredPage);
      }
      expect(await left()).toEqual(nothing);
      const kept = await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
        tx.magicLinkToken.deleteMany({ where: { email: neighborEmail } }),
      );
      expect(kept.count).toBe(1);
    });

    it("keeps the links when the account cannot be deleted", async () => {
      const token = await loginLink();
      await failWrites("User", "DELETE", `OLD."id" = '${userId}'`);
      await expect(remove()).rejects.toThrow();
      await allowWrites();
      expect(await openLoginLink(token)).toBe(
        "https://x.test/create/review?syncDraft=1",
      );
    });

    it("opens no link that was pressed while the deletion ran", async () => {
      const token = await loginLink();
      await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
        tx.ruleDraft.create({ data: { userId, payload: draft } }),
      );

      let removal!: Promise<void>;
      let opening!: Promise<string>;
      await onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
        // The deletion has locked the account when it comes to this row.
        await tx.$queryRaw`SELECT "id" FROM "RuleDraft" WHERE "userId" = ${userId} FOR UPDATE`;
        removal = remove();
        await untilWaiting(tx, 1);
        opening = openLoginLink(token);
        await untilWaiting(tx, 2);
      });

      await expect(removal).resolves.toBeUndefined();
      expect(await opening).toBe(expiredPage);
      expect(await left()).toEqual(nothing);
    });

    it("also deletes what a link brought in just before", async () => {
      const token = await loginLink();

      let removal!: Promise<void>;
      let opening!: Promise<string>;
      await onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
        // The link is spent, and its draft not yet saved, at this lock.
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtextextended(${userId}, 1))`;
        opening = openLoginLink(token).catch(() => "");
        await untilWaiting(tx, 1);
        removal = remove();
        await untilWaiting(tx, 2);
      });

      await expect(removal).resolves.toBeUndefined();
      await opening;
      expect(await left()).toEqual(nothing);
    });
  });

  it("keeps the email-change link when the new address cannot be saved", async () => {
    const token = await emailChangeLink();
    await failWrites("User", "UPDATE", `NEW."id" = '${userId}'`);

    expect(await openEmailChangeLink(token)).toBe(
      "https://x.test/email-change/confirm?error=email_change_server",
    );

    await allowWrites();
    expect(await openEmailChangeLink(token)).toBe(
      "https://x.test/profile?email_change=ok",
    );
    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user.email).toBe(newEmail);
  });

  it("spends an email-change link once when two requests race", async () => {
    const token = await emailChangeLink();

    const destinations = await Promise.all([
      openEmailChangeLink(token),
      openEmailChangeLink(token),
    ]);

    expect(destinations.sort()).toEqual([
      "https://x.test/email-change/confirm?error=email_change_expired",
      "https://x.test/profile?email_change=ok",
    ]);
  });

  describe("asking for an email-change link", () => {
    const otherId = `other-${suffix}`;
    const otherEmail = `other-${suffix}@example.org`;
    const wanted = `wanted-${suffix}@example.org`;

    const askNaming = (account: string | null) =>
      REQUEST_EMAIL_CHANGE(
        new NextRequest("https://x.test/api/user/email-change/request", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            ...(account === null ? {} : { "x-shown-account": account }),
          },
          body: JSON.stringify({ newEmail: wanted }),
        }),
        undefined,
      );

    const accounts = () =>
      prisma.user.findMany({
        where: { id: { in: [userId, otherId] } },
        include: { emailChangeToken: true, sessions: true },
        orderBy: { id: "asc" },
      });

    beforeEach(async ({ onTestFinished }) => {
      mails.link.mockReset().mockResolvedValue(undefined);
      mails.notice.mockReset().mockResolvedValue(undefined);
      browser.session = `session-${randomUUID()}`;
      onTestFinished(async () => {
        browser.session = undefined;
        await onThrowawayDatabase(prisma, databaseUrl, (tx) =>
          tx.user.deleteMany({ where: { id: otherId } }),
        );
      });
      await onThrowawayDatabase(prisma, databaseUrl, async (tx) => {
        await tx.user.create({ data: { id: otherId, email: otherEmail } });
        await tx.session.create({
          data: {
            userId: otherId,
            tokenHash: hashSessionToken(browser.session!, PEPPER),
            expiresAt: new Date(Date.now() + 60_000),
          },
        });
      });
    });

    it("goes ahead only for the account that is named and logged in", async () => {
      const token = await emailChangeLink();
      const before = await accounts();

      for (const named of [userId, null]) {
        const refused = await askNaming(named);
        expect(refused.status).toBe(409);
        expect(await refused.json()).toMatchObject({
          error: { code: "other_account" },
        });
      }
      expect(await accounts()).toEqual(before);
      expect(mails.link).not.toHaveBeenCalled();
      expect(mails.notice).not.toHaveBeenCalled();

      expect((await askNaming(otherId)).status).toBe(200);
      expect(mails.link).toHaveBeenCalledExactlyOnceWith(
        wanted,
        expect.any(String),
        expect.any(String),
      );
      expect(mails.notice).toHaveBeenCalledExactlyOnceWith(otherEmail);
      const after = await accounts();
      const own = after.find((account) => account.id === otherId);
      expect(own?.emailChangeToken?.newEmail).toBe(wanted);
      expect(own?.email).toBe(otherEmail);
      expect(after.find((account) => account.id === userId)).toEqual(
        before.find((account) => account.id === userId),
      );

      expect(await openEmailChangeLink(token)).toBe(
        "https://x.test/profile?email_change=ok",
      );
    });
  });
});
