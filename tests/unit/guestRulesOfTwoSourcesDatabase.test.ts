import { randomUUID } from "node:crypto";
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
/** This browser's cookies. */
const cookieJar = new Map<string, string>();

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
    get: (name: string) => {
      const value = cookieJar.get(name);
      return value ? { name, value } : undefined;
    },
    set: (name: string, value: string) => {
      cookieJar.set(name, value);
    },
  }),
}));

import { GET, POST, PUT } from "../../app/api/auth/guest-claims/route";
import { POST as VERIFY } from "../../app/api/auth/magic-link/verify/route";
import { prisma } from "../../lib/server/db";
import { hashRuleClaimToken, hashSessionToken } from "../../lib/server/hash";
import { shownAccountHeaders } from "../../lib/shownAccountHeader";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

/**
 * Which finished Rules a login is offered, and which reach the account.
 * Skipped unless TEST_DATABASE_URL is set (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")(
  "Finished Rules offered to a login on Postgres",
  () => {
    const PEPPER = "test-pepper-16chars";
    const ADDRESS = "https://x.test/api/auth/guest-claims";
    const suffix = randomUUID().slice(0, 8);
    const secret = (name: string) => `${name}-${suffix}`.padEnd(32, "0");
    const hash = (name: string) => hashRuleClaimToken(secret(name), PEPPER);
    const names = (prefix: string, count: number) =>
      Array.from({ length: count }, (_, n) => `${prefix}${n}`);

    const finish = (name: string) =>
      prisma.publishedRule.create({
        data: {
          title: `${name} ${suffix}`,
          document: { sections: [] },
          claimTokenHash: hash(name),
        },
      });
    const browserHolds = (...rules: string[]) =>
      cookieJar.set("cr_rule_claim", JSON.stringify(rules.map(secret)));

    /** Opens a login link that was asked for with these Rules. */
    async function logIn(person: string, ...fromTheRequest: string[]) {
      const email = `${person}-${suffix}@example.org`;
      const token = randomUUID();
      await prisma.magicLinkToken.create({
        data: {
          email,
          tokenHash: hashSessionToken(token, PEPPER),
          expiresAt: new Date(Date.now() + 3_600_000),
          guestClaimHashes: fromTheRequest.map(hash),
        },
      });
      await VERIFY(
        new NextRequest(
          `https://x.test/api/auth/magic-link/verify?token=${token}`,
          { method: "POST" },
        ),
      );
      return (await prisma.user.findUniqueOrThrow({ where: { email } })).id;
    }

    type Listed = { id: string; title: string }[];
    const short = (rules: Listed) =>
      rules.map((rule) => rule.title.replace(` ${suffix}`, "")).sort();

    async function offered(): Promise<Listed> {
      const res = await GET(new NextRequest(ADDRESS), undefined);
      expect(res.status).toBe(200);
      return (await res.json()).pendingGuestRules;
    }
    const answer = (
      action: "attach" | "decline",
      rules: { id: string }[],
      shownAccount: string,
    ) =>
      POST(
        new NextRequest(ADDRESS, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            ...shownAccountHeaders(shownAccount),
          },
          body: JSON.stringify({ action, ruleIds: rules.map(({ id }) => id) }),
        }),
        undefined,
      );
    const offerAgain = (shownAccount: string) =>
      PUT(
        new NextRequest(ADDRESS, {
          method: "PUT",
          headers: shownAccountHeaders(shownAccount),
        }),
        undefined,
      );
    const inAccount = async (userId: string) =>
      short(await prisma.publishedRule.findMany({ where: { userId } }));

    // Refuses before a test writes or deletes anything.
    beforeAll(() => onThrowawayDatabase(prisma, databaseUrl, async () => {}));
    beforeEach(() => {
      vi.stubEnv("SESSION_SECRET", PEPPER);
      vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
      cookieJar.clear();
    });
    afterEach(async () => {
      vi.unstubAllEnvs();
      await prisma.publishedRule.deleteMany({
        where: { title: { endsWith: suffix } },
      });
      await prisma.user.deleteMany({
        where: { email: { endsWith: `-${suffix}@example.org` } },
      });
    });
    afterAll(() => prisma.$disconnect());

    it("come from the login link and from this browser, each once", async () => {
      await finish("link");
      await finish("both");
      await finish("browser");
      await finish("other");
      browserHolds("both", "browser");
      const ana = await logIn("ana", "link", "both");

      const rules = await offered();
      expect(short(rules)).toEqual(["both", "browser", "link"]);
      expect(await inAccount(ana)).toEqual([]);

      const res = await answer("attach", rules, ana);
      expect(await res.json()).toEqual({ ok: true, claimed: 3 });
      expect(await inAccount(ana)).toEqual(["both", "browser", "link"]);
      expect(await offered()).toEqual([]);
    });

    it("can be eight from each", async () => {
      const link = names("link", 8);
      const browser = names("browser", 8);
      for (const name of [...link, ...browser]) await finish(name);
      browserHolds(...browser);
      const ana = await logIn("ana", ...link);
      const rules = await offered();
      expect(rules).toHaveLength(16);
      await answer("attach", rules, ana);
      expect(await inAccount(ana)).toHaveLength(16);
    });

    it("leave out a Rule that is in an account by now", async () => {
      await finish("first");
      await finish("second");
      browserHolds("first", "second");
      const ana = await logIn("ana");
      const shown = await offered();
      const ben = await prisma.user.create({
        data: { email: `ben-${suffix}@example.org` },
      });
      await prisma.publishedRule.updateMany({
        where: { claimTokenHash: hash("first") },
        data: { userId: ben.id, claimTokenHash: null },
      });
      const res = await answer("attach", shown, ana);
      expect(await res.json()).toEqual({ ok: true, claimed: 1 });
      expect(await inAccount(ana)).toEqual(["second"]);
      expect(await inAccount(ben.id)).toEqual(["first"]);
    });

    it("go only to the account the page shows", async () => {
      await finish("browser");
      browserHolds("browser");
      const ana = await logIn("ana");
      const rules = await offered();
      const ben = await logIn("ben");
      expect((await answer("attach", rules, ana)).status).toBe(409);
      expect((await offerAgain(ana)).status).toBe(409);
      expect(await inAccount(ana)).toEqual([]);
      expect(await inAccount(ben)).toEqual([]);
      expect(short(await offered())).toEqual(["browser"]);
    });

    it("stay on the list until the page has shown them", async () => {
      await finish("shown");
      await finish("later");
      browserHolds("shown", "later");
      const ana = await logIn("ana");
      const shown = (await offered()).filter(({ title }) =>
        title.startsWith("shown"),
      );
      await answer("attach", shown, ana);
      expect(await inAccount(ana)).toEqual(["shown"]);
      expect(short(await offered())).toEqual(["later"]);
    });

    it("are only those of the link and of this browser", async () => {
      const other = await finish("other");
      await finish("browser");
      browserHolds("browser", "nowhere");
      const ana = await logIn("ana", "unknown");
      expect(short(await offered())).toEqual(["browser"]);
      const res = await answer("attach", [other], ana);
      expect(await res.json()).toEqual({ ok: true, claimed: 0 });
      expect(await inAccount(ana)).toEqual([]);
    });

    it("stay in this browser after Do not add, and can be offered again", async () => {
      await finish("browser");
      browserHolds("browser");
      const held = cookieJar.get("cr_rule_claim");
      const ana = await logIn("ana");
      await answer("decline", await offered(), ana);
      expect(await offered()).toEqual([]);
      expect(cookieJar.get("cr_rule_claim")).toBe(held);

      const res = await offerAgain(ana);
      expect(short((await res.json()).rules)).toEqual(["browser"]);
      const again = await offered();
      expect(short(again)).toEqual(["browser"]);
      await answer("attach", again, ana);
      expect(await inAccount(ana)).toEqual(["browser"]);
      expect(await (await offerAgain(ana)).json()).toEqual({ rules: [] });
    });

    it("keep those of the link when this browser's are offered again", async () => {
      await finish("browser");
      await finish("link");
      browserHolds("browser");
      const ana = await logIn("ana", "link");
      const res = await offerAgain(ana);
      expect(short((await res.json()).rules)).toEqual(["browser"]);
      expect(short(await offered())).toEqual(["browser", "link"]);
    });
  },
);
