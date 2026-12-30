import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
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

const PEPPER = "test-pepper-16chars";
const databaseUrl = process.env.TEST_DATABASE_URL?.trim() ?? "";
/** One browser: every cookie the routes set is sent with the next request. */
const jar = new Map<string, string>();
const sendMailMock = vi.fn();

vi.mock("../../lib/server/db", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return {
    prisma: new PrismaClient({
      datasourceUrl: process.env.TEST_DATABASE_URL?.trim() || undefined,
      log: [],
    }),
  };
});

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) =>
      jar.has(name) ? { name, value: jar.get(name) } : undefined,
    set: (name: string, value: string, options?: { maxAge?: number }) => {
      if (options?.maxAge === 0) jar.delete(name);
      else jar.set(name, value);
    },
    delete: (name: string) => jar.delete(name),
  }),
}));

vi.mock("nodemailer", () => ({
  default: {
    createTransport: () => ({
      sendMail: async (mail: { to: string }) => {
        sendMailMock(mail.to);
        return { messageId: "local" };
      },
    }),
  },
}));

import { POST as ASK_FOR_NEW_LINK } from "../../app/api/invites/rule-stakeholder/resend/route";
import {
  GET as FOLLOW,
  POST as ACCEPT,
} from "../../app/api/invites/rule-stakeholder/verify/route";
import { GET as READ_RULE } from "../../app/api/rules/[id]/route";
import { GET as READ_SHARE } from "../../app/api/rules/[id]/share/route";
import { DELETE as REMOVE } from "../../app/api/rules/[id]/stakeholders/[stakeholderId]/route";
import { POST as RESEND } from "../../app/api/rules/[id]/stakeholders/[stakeholderId]/resend/route";
import {
  GET as LIST,
  POST as INVITE,
} from "../../app/api/rules/[id]/stakeholders/route";
import { GET as MY_RULES } from "../../app/api/rules/me/route";
import { POST as CHANGE_EMAIL } from "../../app/api/user/email-change/verify/route";
import { inviteConfirmPath } from "../../lib/create/confirmLinkPaths";
import { prisma } from "../../lib/server/db";
import { hashSessionToken } from "../../lib/server/hash";
import {
  createSessionForUser,
  setSessionCookie,
} from "../../lib/server/session";
import { findWrongInviteAccount } from "../../lib/server/wrongInviteAccount";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

const ORIGIN = "https://x.test";
const HOUR_MS = 60 * 60 * 1000;

/**
 * Invitations match by their account, asked of the real routes with stored rows
 * and sessions. Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")(
  "Invitations match by their account",
  () => {
    type Person = { id: string; email: string };
    let suffix: string;
    let requests = 0;
    let owner: Person;
    /** Accepted, and has another address by now where a test says "moved". */
    let ana: Person;
    /** Has the address the invitation went to. */
    let ben: Person;
    let ruleId: string;
    let token: string;
    let invitedAddress: string;

    function request(method: string, url: string, body?: unknown) {
      requests += 1;
      return new NextRequest(`${ORIGIN}${url}`, {
        method,
        headers: {
          "content-type": "application/json",
          // Some limits are per network.
          "x-forwarded-for": `10.8.${requests >> 8}.${requests & 255}`,
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    }

    const rulesUrl = (rest = "") => `/api/rules/${ruleId}${rest}`;
    const byRule = () => ({ params: Promise.resolve({ id: ruleId }) });
    const byRow = (stakeholderId: string) => ({
      params: Promise.resolve({ id: ruleId, stakeholderId }),
    });

    const verifyUrl = () =>
      `/api/invites/rule-stakeholder/verify?token=${token}`;
    const follow = () => FOLLOW(request("GET", verifyUrl()));
    const accept = () => ACCEPT(request("POST", verifyUrl()));
    const askForNewLink = (email: string) =>
      ASK_FOR_NEW_LINK(
        request("POST", "/api/invites/rule-stakeholder/resend", {
          token,
          email,
        }),
        undefined,
      );
    const invite = (email: string) =>
      INVITE(request("POST", rulesUrl("/stakeholders"), { email }), byRule());
    const readStatus = async () =>
      (await READ_RULE(request("GET", rulesUrl()), byRule())).status;

    /** Where an answer sends the browser, in the words of the tables below. */
    function destination(res: Response) {
      const url = new URL(res.headers.get("location") ?? "", ORIGIN);
      if (url.pathname === `/invite/${ruleId}`) return "Rule";
      if (url.pathname + url.search === inviteConfirmPath(token))
        return "confirm";
      if (url.pathname + url.search === verifyUrl()) return "same link";
      if (url.pathname === "/invite/expired") return "expired";
      if (url.searchParams.get("error") === "stakeholder_wrong_account") {
        return "wrong account";
      }
      return url.searchParams.get("next") === `/invite/${ruleId}`
        ? "login, then Rule"
        : url.pathname + url.search;
    }

    async function open(userId: string, inviteRuleIds?: string[]) {
      jar.clear();
      const session = await createSessionForUser(userId, { inviteRuleIds });
      await setSessionCookie(session.token, session.expiresAt);
    }

    type Row = Partial<Prisma.RuleStakeholderUncheckedCreateInput>;
    const link = (): Row => {
      token = `invite-${randomUUID()}`;
      return {
        inviteTokenHash: hashSessionToken(token, PEPPER),
        inviteExpiresAt: new Date(Date.now() + HOUR_MS),
      };
    };
    const store = (row: Row = {}) =>
      prisma.ruleStakeholder.create({
        data: {
          ruleId,
          email: invitedAddress,
          invitedByUserId: owner.id,
          ...link(),
          ...row,
        },
      });
    /** The row as it is once accepted by `person`. */
    const accepted = (person: Person | null): Row => ({
      userId: person?.id ?? null,
      acceptedAt: new Date(),
    });
    /** The same person after they asked for a new link. */
    const renewed = (person: Person): Row => ({ userId: person.id });
    const storedRows = () =>
      prisma.ruleStakeholder.findMany({
        where: { ruleId },
        orderBy: { id: "asc" },
      });
    const markDeleting = () =>
      prisma.publishedRule.update({
        where: { id: ruleId },
        data: { deletingSince: new Date() },
      });

    const account = async (email: string): Promise<Person> => {
      const { id } = await prisma.user.create({ data: { email } });
      return { id, email };
    };
    const address = (name: string) => `${name}-${suffix}@example.org`;

    beforeAll(async () => {
      // Refuses before a test writes or deletes anything.
      await onThrowawayDatabase(prisma, databaseUrl, async () => {});
    });

    beforeEach(async () => {
      vi.stubEnv("SESSION_SECRET", PEPPER);
      vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
      vi.stubEnv("CLOUDRON_MAIL_SMTP_SERVER", "mail.invalid");
      vi.stubEnv("CLOUDRON_MAIL_SMTP_PORT", "25");
      sendMailMock.mockReset();
      jar.clear();
      suffix = randomUUID().slice(0, 8);
      invitedAddress = address("invited");
      owner = await account(address("owner"));
      ana = await account(address("ana"));
      ben = await account(invitedAddress);
      ({ id: ruleId } = await prisma.publishedRule.create({
        data: {
          userId: owner.id,
          title: `Juniper ${suffix}`,
          document: { sections: [] },
        },
      }));
    });

    afterEach(async () => {
      vi.unstubAllEnvs();
      if (!suffix) return;
      await prisma.publishedRule.deleteMany({
        where: { title: { contains: suffix } },
      });
      await prisma.user.deleteMany({ where: { email: { contains: suffix } } });
    });

    afterAll(async () => {
      await prisma.$disconnect();
    });

    describe.each([
      ["", false],
      [" while the Rule is being deleted", true],
    ])("reading the Rule%s", (_when, isDeleting) => {
      it.each<[string, () => Row, () => Person, boolean]>([
        ["not accepted, its address", () => ({}), () => ben, true],
        [
          "without an account, its address",
          () => accepted(null),
          () => ben,
          true,
        ],
        ["accepted, its account", () => accepted(ben), () => ben, true],
        ["moved, its account", () => accepted(ana), () => ana, true],
        ["moved, its address", () => accepted(ana), () => ben, false],
        [
          "moved with a new link, its account",
          () => renewed(ana),
          () => ana,
          true,
        ],
        [
          "moved with a new link, its address",
          () => renewed(ana),
          () => ben,
          false,
        ],
        ["neither account nor address", () => accepted(ben), () => ana, false],
      ])("an invitation %s", async (_name, row, who, opens) => {
        await store(row());
        if (isDeleting) await markDeleting();
        await open(who().id);

        expect(await readStatus()).toBe(opens ? 200 : 404);
      });
    });

    describe("the owner's Share list", () => {
      it.each<[string, () => Row, boolean]>([
        ["their address, no account", () => ({ email: owner.email }), false],
        [
          "their address and account",
          () => ({ email: owner.email, ...accepted(owner) }),
          false,
        ],
        ["another address, their account", () => accepted(owner), true],
        [
          "their address, another account",
          () => ({ email: owner.email, ...accepted(ana) }),
          true,
        ],
        ["another address, no account", () => ({}), true],
        ["another address and account", () => accepted(ana), true],
      ])("%s", async (_name, row, isShown) => {
        const { id, email } = await store(row());
        await open(owner.id);

        const res = await READ_SHARE(
          request("GET", rulesUrl("/share")),
          byRule(),
        );
        const { readers } = (await res.json()).share as {
          readers: { id: string; email: string }[];
        };

        expect(readers.map((r) => [r.id, r.email])).toEqual(
          isShown ? [[id, email]] : [],
        );
        if (!isShown) return;
        // Whoever is on the list can be taken off it.
        const removed = await REMOVE(
          request("DELETE", rulesUrl(`/stakeholders/${id}`)),
          byRow(id),
        );
        expect(removed.status).toBe(200);
        expect(await storedRows()).toEqual([]);
      });
    });

    describe("the owner's invitations", () => {
      it.each<[string, () => Row]>([
        ["accepted", () => accepted(ben)],
        ["with a new link", () => renewed(ben)],
        [
          "with a new link that never went out",
          () => ({
            ...renewed(ben),
            sendingAt: new Date(Date.now() - HOUR_MS),
          }),
        ],
        ["moved", () => accepted(ana)],
        ["moved with a new link", () => renewed(ana)],
      ])("keep one that is %s as accepted", async (_name, row) => {
        const before = await store(row());
        await open(owner.id);

        const list = await LIST(
          request("GET", rulesUrl("/stakeholders")),
          byRule(),
        );
        expect((await list.json()).stakeholders).toMatchObject([
          { email: invitedAddress, status: "accepted" },
        ]);
        expect((await invite(invitedAddress)).status).toBe(409);
        const again = await RESEND(
          request("POST", rulesUrl(`/stakeholders/${before.id}/resend`)),
          byRow(before.id),
        );
        expect(again.status).toBe(400);
        expect(await storedRows()).toEqual([before]);
        expect(sendMailMock).not.toHaveBeenCalled();
      });

      it("invite the address again once it is off the list", async () => {
        const { id } = await store(accepted(ana));
        await open(owner.id);
        await REMOVE(
          request("DELETE", rulesUrl(`/stakeholders/${id}`)),
          byRow(id),
        );

        expect((await invite(invitedAddress)).status).toBe(201);

        expect(sendMailMock.mock.calls).toEqual([[invitedAddress]]);
        await open(ben.id);
        expect(await readStatus()).toBe(200);
        await open(ana.id);
        expect(await readStatus()).toBe(404);
      });
    });

    describe("asking for a new link", () => {
      it.each<[string, () => Row, () => string, boolean]>([
        ["not accepted", () => ({}), () => invitedAddress, true],
        ["accepted", () => accepted(ben), () => invitedAddress, true],
        [
          "without an account",
          () => accepted(null),
          () => invitedAddress,
          true,
        ],
        [
          "accepted, another address",
          () => accepted(ben),
          () => ana.email,
          false,
        ],
        ["moved", () => accepted(ana), () => invitedAddress, false],
        [
          "moved, the account's address",
          () => accepted(ana),
          () => ana.email,
          false,
        ],
        [
          "moved with a new link",
          () => renewed(ana),
          () => invitedAddress,
          false,
        ],
      ])("%s", async (_name, row, email, isSent) => {
        const before = await store(row());

        const res = await askForNewLink(email());

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ ok: true });
        expect(sendMailMock.mock.calls).toEqual(
          isSent ? [[invitedAddress]] : [],
        );
        const [after] = await storedRows();
        if (!isSent) {
          expect(after).toEqual(before);
          return;
        }
        expect(after).toMatchObject({
          userId: before.userId,
          acceptedAt: null,
        });
        expect(after.inviteTokenHash).not.toBe(before.inviteTokenHash);
        if (!before.userId) return;
        await open(before.userId);
        expect(await readStatus()).toBe(200);
      });
    });

    describe("opening the link", () => {
      type Browser = () => Promise<void>;
      const loggedOut: Browser = async () => {};
      const anaLogin: Browser = () => open(ana.id);
      const benLogin: Browser = () => open(ben.id);
      const anaOpened: Browser = () => open(ana.id, [ruleId]);
      const anaOpenedAnother: Browser = () => open(ana.id, ["another-rule"]);
      const benOpened: Browser = () => open(ben.id, [ruleId]);

      it.each<[string, () => Row, Browser, string]>([
        ["not accepted, logged out", () => ({}), loggedOut, "confirm"],
        ["not accepted, its address", () => ({}), benLogin, "confirm"],
        ["not accepted, another login", () => ({}), anaLogin, "wrong account"],
        [
          "with a new link, logged out",
          () => renewed(ben),
          loggedOut,
          "confirm",
        ],
        [
          "with a new link, its account",
          () => renewed(ben),
          benLogin,
          "confirm",
        ],
        [
          "with a new link, another login",
          () => renewed(ben),
          anaLogin,
          "wrong account",
        ],
      ])("%s", async (_name, row, browser, first) => {
        await store(row());
        await browser();

        expect(destination(await follow())).toBe(first);
        const res = await accept();

        const isTheirs = first === "confirm";
        expect(destination(res)).toBe(isTheirs ? "Rule" : first);
        expect((await storedRows())[0].userId).toBe(
          isTheirs ? ben.id : (row().userId ?? null),
        );
        expect(await readStatus()).toBe(isTheirs ? 200 : 404);
      });

      it.each<[string, () => Row, Browser, string]>([
        ["accepted, logged out", () => accepted(ben), loggedOut, "expired"],
        ["accepted, its account", () => accepted(ben), benLogin, "Rule"],
        ["accepted, opened here", () => accepted(ben), benOpened, "Rule"],
        [
          "accepted, another opened here",
          () => accepted(ben),
          anaOpened,
          "expired",
        ],
        [
          "without an account, logged out",
          () => accepted(null),
          loggedOut,
          "expired",
        ],
        [
          "without an account, its address",
          () => accepted(null),
          benLogin,
          "Rule",
        ],
        [
          "run out, logged out",
          () => ({ inviteExpiresAt: new Date(0) }),
          loggedOut,
          "expired",
        ],
      ])("%s", async (_name, row, browser, expected) => {
        const before = await store(row());
        await browser();

        expect(destination(await follow())).toBe(expected);
        expect(destination(await accept())).toBe(expected);
        expect(await storedRows()).toEqual([before]);
      });

      describe.each<[string, () => Row, boolean]>([
        ["moved", () => accepted(ana), false],
        ["moved, being deleted", () => accepted(ana), true],
        ["moved with a new link", () => renewed(ana), false],
        ["moved with a new link, being deleted", () => renewed(ana), true],
        [
          "moved with a new link that ran out",
          () => ({ ...renewed(ana), inviteExpiresAt: new Date(0) }),
          false,
        ],
      ])("%s", (_state, row, isDeleting) => {
        it.each<[string, Browser, string, number]>([
          ["its account", anaLogin, "Rule", 200],
          ["its address", benLogin, "wrong account", 404],
          ["logged out", loggedOut, "login, then Rule", 404],
          ["its account opened it here", anaOpened, "Rule", 200],
          [
            "its account opened another Rule here",
            anaOpenedAnother,
            "login, then Rule",
            401,
          ],
          ["its address opened it here", benOpened, "login, then Rule", 401],
        ])("%s", async (_name, browser, expected, status) => {
          const before = await store(row());
          if (isDeleting) await markDeleting();
          await browser();
          const cookies = new Map(jar);
          const people = await prisma.user.count();

          expect(destination(await follow())).toBe(expected);
          expect(destination(await accept())).toBe(expected);

          expect(await storedRows()).toEqual([before]);
          expect(new Map(jar)).toEqual(cookies);
          expect(await prisma.user.count()).toBe(people);
          expect(await readStatus()).toBe(status);
        });
      });

      it("names the invited address only while that address opens it", async () => {
        const next = () => inviteConfirmPath(token);
        const { id } = await store(renewed(ben));
        expect(await findWrongInviteAccount(next(), owner.email)).toMatchObject(
          {
            invitedEmail: invitedAddress,
          },
        );

        await prisma.ruleStakeholder.update({
          where: { id },
          data: renewed(ana),
        });
        expect(await findWrongInviteAccount(next(), owner.email)).toBeNull();
      });
    });

    it("lists a Rule once for an account invited at two addresses", async () => {
      await store(accepted(ana));
      await store({ email: ana.email, ...accepted(ana) });
      await open(ana.id);

      const res = await MY_RULES(request("GET", "/api/rules/me"), undefined);

      expect((await res.json()).rules).toMatchObject([
        { id: ruleId, role: "stakeholder" },
      ]);
    });

    describe("two changes at once", () => {
      /**
       * Starts each request once the one before it waits for `change`, which is
       * stored after all of them have read.
       */
      async function during<T>(
        change: (_tx: Prisma.TransactionClient) => Promise<unknown>,
        starts: (() => Promise<T>)[],
      ): Promise<T[]> {
        const started: Promise<T>[] = [];
        await prisma.$transaction(
          async (tx) => {
            await change(tx);
            for (const start of starts) {
              started.push(start());
              await vi.waitFor(
                async () => {
                  const [{ waiting }] = await prisma.$queryRaw<
                    { waiting: number }[]
                  >`
                  SELECT count(*)::int AS waiting FROM pg_stat_activity
                  WHERE datname = current_database() AND wait_event_type = 'Lock'`;
                  expect(waiting).toBe(started.length);
                },
                { timeout: 10_000, interval: 20 },
              );
            }
          },
          { timeout: 30_000 },
        );
        return Promise.all(started);
      }

      const lockRule = (tx: Prisma.TransactionClient) =>
        tx.$queryRaw`SELECT "id" FROM "PublishedRule" WHERE "id" = ${ruleId} FOR UPDATE`;
      const moveBen = (tx: Prisma.TransactionClient) =>
        tx.user.update({
          where: { id: ben.id },
          data: { email: address("moved") },
        });
      const sessions = () =>
        prisma.session.count({
          where: { user: { email: { contains: suffix } } },
        });
      const people = () =>
        prisma.user.count({ where: { email: { contains: suffix } } });

      it("asking for a new link, and a new address", async () => {
        const before = await store(accepted(ben));

        const [res] = await during(
          async (tx) => {
            await lockRule(tx);
            await moveBen(tx);
          },
          [() => askForNewLink(invitedAddress)],
        );

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ ok: true });
        expect(sendMailMock).not.toHaveBeenCalled();
        expect(await storedRows()).toEqual([before]);
      });

      it("a new address, and then accepting", async () => {
        const before = await store(renewed(ben));

        const [res] = await during(moveBen, [accept]);

        expect(res.status).toBe(303);
        expect(destination(res)).toBe("same link");
        expect(destination(await follow())).toBe("login, then Rule");
        expect(await storedRows()).toEqual([before]);
        expect(await sessions()).toBe(0);
        expect(await people()).toBe(3);
      });

      it("a new address, and then accepting while logged in", async () => {
        const before = await store();
        await open(ben.id);

        const [res] = await during(moveBen, [accept]);

        expect(destination(res)).toBe("same link");
        expect(destination(await follow())).toBe("wrong account");
        expect(await storedRows()).toEqual([before]);
      });

      it("accepting, and then a new address", async () => {
        await store(renewed(ben));
        const change = `change-${randomUUID()}`;
        await prisma.emailChangeToken.create({
          data: {
            userId: ben.id,
            newEmail: address("moved"),
            tokenHash: hashSessionToken(change, PEPPER),
            expiresAt: new Date(Date.now() + HOUR_MS),
          },
        });

        const [res, changed] = await during(lockRule, [
          accept,
          () =>
            CHANGE_EMAIL(
              request("POST", `/api/user/email-change/verify?token=${change}`),
            ),
        ]);

        expect(destination(res)).toBe("Rule");
        expect(changed.headers.get("location")).toBe(
          `${ORIGIN}/profile?email_change=ok`,
        );
        expect(await storedRows()).toMatchObject([
          { userId: ben.id, acceptedAt: expect.any(Date) },
        ]);
        expect(await people()).toBe(3);
        await open(ben.id);
        expect(await readStatus()).toBe(200);
      });

      it("two presses on one link", async () => {
        const email = address("nobody-yet");
        await store({ email });

        const answers = await during(lockRule, [accept, accept]);

        expect(answers.map(destination)).toEqual(["Rule", "Rule"]);
        const { id } = await prisma.user.findUniqueOrThrow({
          where: { email },
        });
        expect(await storedRows()).toMatchObject([
          { userId: id, acceptedAt: expect.any(Date) },
        ]);
        expect(await readStatus()).toBe(200);
      });

      it("deleting the account, and then accepting", async () => {
        await store(renewed(ben));

        const [res] = await during(
          (tx) => tx.user.delete({ where: { id: ben.id } }),
          [accept],
        );

        expect(destination(res)).toBe("same link");
        expect(await storedRows()).toMatchObject([
          { userId: null, acceptedAt: null },
        ]);
        expect(await people()).toBe(2);
        // The row has no account now, so its address counts again.
        expect(destination(await follow())).toBe("confirm");
        expect(destination(await accept())).toBe("Rule");
        expect(await readStatus()).toBe(200);
      });

      it("taking the person off the list, and then accepting", async () => {
        const { id } = await store();

        const [res] = await during(
          async (tx) => {
            await lockRule(tx);
            await tx.ruleStakeholder.delete({ where: { id } });
          },
          [accept],
        );

        expect(destination(res)).toBe("same link");
        expect(destination(await follow())).toBe("expired");
        expect(await sessions()).toBe(0);
      });
    });
  },
);
