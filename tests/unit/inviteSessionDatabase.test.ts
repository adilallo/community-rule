import { randomUUID } from "node:crypto";
import { readdirSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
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

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("page:not-found");
  },
  redirect: (to: string) => {
    throw new Error(`page:redirect ${to}`);
  },
}));

// Nothing may leave this machine, whatever the routes below are asked to do.
vi.mock("nodemailer", () => ({
  default: {
    createTransport: () => ({ sendMail: async () => ({ messageId: "local" }) }),
  },
}));

import InvitedPage from "../../app/(app)/invite/[ruleId]/page";
import RulePage from "../../app/(marketing)/rules/[id]/page";
import { POST as OPEN_LOGIN_LINK } from "../../app/api/auth/magic-link/verify/route";
import { GET as SESSION } from "../../app/api/auth/session/route";
import {
  GET as FOLLOW_INVITATION,
  POST as ACCEPT_INVITATION,
} from "../../app/api/invites/rule-stakeholder/verify/route";
import { POST as MAKE_COPY } from "../../app/api/rules/[id]/make-copy/route";
import { GET as READ_RULE } from "../../app/api/rules/[id]/route";
import { GET as MY_RULES } from "../../app/api/rules/me/route";
import { GET as FILE } from "../../app/api/uploads/[id]/route";
import { POST as OPEN_EMAIL_CHANGE_LINK } from "../../app/api/user/email-change/verify/route";
import { prisma } from "../../lib/server/db";
import { hashSessionToken } from "../../lib/server/hash";
import { issueGuestUploadGrantCookie } from "../../lib/server/uploads/uploadGrantCookie";
import { onThrowawayDatabase } from "../utils/throwawayDatabase";

const API_DIR = path.join(process.cwd(), "app/api");
const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;
type RouteModule = Partial<
  Record<string, (_request: NextRequest, _ctx: unknown) => Promise<Response>>
>;

/**
 * What an opened invitation can reach, asked of every route with a real
 * session, cookie and rows. Skipped unless TEST_DATABASE_URL is set
 * (docs/testing-guide.md).
 */
describe.skipIf(databaseUrl === "")("An invitation session on Postgres", () => {
  const document = {
    sections: [
      {
        categoryName: "Values",
        entries: [{ title: "Care", body: "We look after the garden." }],
      },
    ],
  };
  let suffix: string;
  let reader: { id: string; email: string };
  let owner: { id: string; email: string };
  let invitedRule: { id: string };
  let secondRule: { id: string };
  let ownPrivateRule: { id: string };
  let strangersRule: { id: string };
  let uploadRoot = "";
  let requests = 0;

  const secret = () => `Unopened ${suffix}`;

  function request(method: string, url: string, body?: unknown) {
    requests += 1;
    return new NextRequest(`https://x.test${url}`, {
      method,
      headers: {
        "content-type": "application/json",
        // Limits are per network, and hundreds of requests run here.
        "x-forwarded-for": `10.9.${requests >> 8}.${requests & 255}`,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  }

  const byId = (id: string) => ({ params: Promise.resolve({ id }) });
  const readRule = (id: string) =>
    READ_RULE(request("GET", `/api/rules/${id}`), byId(id));
  const makeCopy = (id: string, communityAvatarUrl?: string) =>
    MAKE_COPY(
      request("POST", `/api/rules/${id}/make-copy`, {
        title: `Copy ${suffix}`,
        communityAvatarUrl,
      }),
      byId(id),
    );
  const readFileById = (id: string) =>
    FILE(request("GET", `/api/uploads/${id}`), byId(id));
  const myRules = () => MY_RULES(request("GET", "/api/rules/me"), undefined);
  const session = async () => {
    const res = await SESSION(request("GET", "/api/auth/session"), undefined);
    return { res, body: await res.json() };
  };

  /** Where the page sends the browser, or "shown". */
  async function visit(page: () => Promise<unknown>) {
    try {
      await page();
      return "shown";
    } catch (err) {
      return (err as Error).message;
    }
  }
  const invitedPage = (ruleId: string) =>
    visit(() =>
      InvitedPage({
        params: Promise.resolve({ ruleId }),
        searchParams: Promise.resolve({}),
      }),
    );
  const rulePage = (id: string) =>
    visit(() => RulePage({ params: Promise.resolve({ id }) }));

  async function invitation(ruleId: string, email = reader.email) {
    const token = `invite-${randomUUID()}`;
    await prisma.ruleStakeholder.create({
      data: {
        ruleId,
        email,
        inviteTokenHash: hashSessionToken(token, PEPPER),
        inviteExpiresAt: new Date(Date.now() + 60_000),
      },
    });
    return token;
  }

  const inviteUrl = (token: string) =>
    `/api/invites/rule-stakeholder/verify?token=${token}`;
  const accept = (token: string) =>
    ACCEPT_INVITATION(request("POST", inviteUrl(token)));

  async function openInvitation(ruleId: string, email?: string) {
    const token = await invitation(ruleId, email);
    const res = await accept(token);
    expect(res.headers.get("location")).toBe(`https://x.test/invite/${ruleId}`);
    return token;
  }

  async function logIn() {
    const token = `login-${randomUUID()}`;
    await prisma.magicLinkToken.create({
      data: {
        email: reader.email,
        tokenHash: hashSessionToken(token, PEPPER),
        expiresAt: new Date(Date.now() + 60_000),
        nextPath: "/profile",
      },
    });
    const res = await OPEN_LOGIN_LINK(
      request("POST", `/api/auth/magic-link/verify?token=${token}`),
    );
    expect(res.headers.get("location")).toBe("https://x.test/profile");
  }

  const storedSessions = () =>
    prisma.session.findMany({
      where: { userId: reader.id },
      select: { kind: true, inviteRuleIds: true },
    });

  beforeAll(async () => {
    // Refuses before a test writes or deletes anything.
    await onThrowawayDatabase(prisma, databaseUrl, async () => {});
    uploadRoot = await mkdtemp(path.join(tmpdir(), "invite-session-"));
  });

  beforeEach(async () => {
    vi.stubEnv("SESSION_SECRET", PEPPER);
    vi.stubEnv("CLOUDRON_POSTGRESQL_URL", databaseUrl);
    vi.stubEnv("CLOUDRON_MAIL_SMTP_SERVER", "mail.invalid");
    vi.stubEnv("CLOUDRON_MAIL_SMTP_PORT", "25");
    vi.stubEnv("UPLOAD_ROOT", uploadRoot);
    jar.clear();
    suffix = randomUUID().slice(0, 8);
    [reader, owner] = await Promise.all(
      ["reader", "owner"].map((name) =>
        prisma.user.create({
          data: { email: `${name}-${suffix}@example.org` },
        }),
      ),
    );
    const store = (userId: string, title: string) =>
      prisma.publishedRule.create({ data: { userId, title, document } });
    invitedRule = await store(owner.id, `Invited ${suffix}`);
    secondRule = await store(owner.id, secret());
    ownPrivateRule = await store(reader.id, secret());
    strangersRule = await store(owner.id, secret());
    await prisma.ruleDraft.create({
      data: { userId: reader.id, payload: { title: secret() } },
    });
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await prisma.magicLinkToken.deleteMany({
      where: { email: { contains: suffix } },
    });
    await prisma.publishedRule.deleteMany({
      where: { title: { contains: suffix } },
    });
    await prisma.user.deleteMany({ where: { email: { contains: suffix } } });
  });

  afterAll(async () => {
    if (uploadRoot) await rm(uploadRoot, { recursive: true, force: true });
    await prisma.$disconnect();
  });

  /** Every handler under `app/api`, asked about one Rule. */
  async function askEveryRoute(
    ruleId: string,
    openBrowser: () => Promise<void>,
  ) {
    const answers: Record<string, { status: number; body: string }> = {};
    const files = readdirSync(API_DIR, {
      recursive: true,
      encoding: "utf8",
    }).filter((file) => path.basename(file) === "route.ts");
    for (const file of files) {
      const mod = (await import(
        /* @vite-ignore */ path.join(API_DIR, file)
      )) as RouteModule;
      for (const method of METHODS) {
        const handle = mod[method];
        if (!handle) continue;
        jar.clear();
        await openBrowser();
        const res = await handle(
          request(
            method,
            "/api/x",
            method === "GET"
              ? undefined
              : {
                  title: `Sent ${suffix}`,
                  summary: null,
                  document,
                  payload: { title: `Sent ${suffix}` },
                  visibility: "private",
                  date: "",
                  how: "",
                  action: "attach",
                  email: `new-${requests}-${suffix}@example.org`,
                  newEmail: `new-${requests}-${suffix}@example.org`,
                },
          ),
          {
            params: Promise.resolve({
              id: ruleId,
              stakeholderId: "none",
              format: "md",
              slug: "none",
            }),
          },
        );
        answers[`${method} ${path.dirname(file)}`] = {
          status: res.status,
          body: await res.text(),
        };
      }
    }
    return answers;
  }

  it.each([
    [
      "their own Rule",
      () => ownPrivateRule.id,
      { "GET rules/[id]": [404, 401] },
    ],
    [
      "a Rule they were also invited to",
      () => secondRule.id,
      { "GET rules/[id]": [404, 401] },
    ],
    [
      "the Rule whose invitation they opened",
      () => invitedRule.id,
      { "GET rules/[id]": [404, 200], "POST rules/[id]/make-copy": [401, 200] },
    ],
  ])(
    "gets a stranger's answer from every route but the named ones: %s",
    async (_name, ruleId, expected) => {
      const strangers = await askEveryRoute(ruleId(), async () => {});

      await invitation(secondRule.id);
      await openInvitation(invitedRule.id);
      const opened = new Map(jar);
      const row = await prisma.session.findFirstOrThrow({
        where: { userId: reader.id },
      });
      // Logging out is one of the routes, so the session is put back each time.
      const invited = await askEveryRoute(ruleId(), async () => {
        for (const [name, value] of opened) jar.set(name, value);
        await prisma.session.upsert({
          where: { id: row.id },
          create: {
            id: row.id,
            userId: row.userId,
            tokenHash: row.tokenHash,
            expiresAt: row.expiresAt,
            kind: row.kind,
            inviteRuleIds: row.inviteRuleIds,
            inviteFileIds: row.inviteFileIds,
          },
          update: {},
        });
      });

      expect(Object.keys(invited).length).toBeGreaterThanOrEqual(45);
      const different = Object.fromEntries(
        Object.entries(invited)
          .filter(([name, { status }]) => status !== strangers[name].status)
          .map(([name, { status }]) => [
            name,
            [strangers[name].status, status],
          ]),
      );
      expect(different).toEqual(expected);
      for (const [name, { body }] of Object.entries(invited)) {
        expect(body, name).not.toContain(secret());
        expect(body, name).not.toContain(ownPrivateRule.id);
        expect(body, name).not.toContain(secondRule.id);
      }
      expect(
        await prisma.publishedRule.count({ where: { title: secret() } }),
      ).toBe(3);
    },
    60_000,
  );

  async function storeFile(ruleId: string) {
    const id = randomUUID();
    await writeFile(path.join(uploadRoot, `${id}.png`), "png");
    await prisma.upload.create({
      data: {
        id,
        ruleId,
        userId: ruleId === ownPrivateRule.id ? reader.id : owner.id,
        mimeType: "image/png",
        byteLength: 3,
        purpose: "customMethodAttachment",
      },
    });
    return id;
  }

  it("reads and copies the invited Rule, with its files", async () => {
    await openInvitation(invitedRule.id);
    const shown = await storeFile(invitedRule.id);
    const hidden = await storeFile(ownPrivateRule.id);
    // Whoever writes a Rule can name any file in it.
    const blocks = [shown, hidden].map((id) => ({
      label: "Map",
      body: "",
      imageUrl: `/api/uploads/${id}`,
    }));
    const [values] = document.sections;
    await prisma.publishedRule.update({
      where: { id: invitedRule.id },
      data: {
        document: {
          sections: [
            { ...values, entries: [{ ...values.entries[0], blocks }] },
          ],
        },
      },
    });

    expect(await invitedPage(invitedRule.id)).toBe("shown");
    expect((await readRule(invitedRule.id)).status).toBe(200);
    expect((await readFileById(shown)).status).toBe(200);
    expect((await readFileById(hidden)).status).toBe(404);
    const copy = await makeCopy(invitedRule.id);
    expect(copy.status).toBe(200);
    const { rule } = (await copy.json()) as {
      rule: { id: string; document: typeof document };
    };
    // The copy is in the account, so opening it takes a login too. Its page is
    // on screen already and shows the files that were copied, no others.
    expect((await readRule(rule.id)).status).toBe(401);
    const copied = await prisma.upload.findFirstOrThrow({
      where: { ruleId: rule.id },
    });
    expect(JSON.stringify(rule.document)).toContain(copied.id);
    const addedLater = await storeFile(rule.id);
    const file = await readFileById(copied.id);
    expect(file.status).toBe(200);
    expect(file.headers.get("cache-control")).toBe("private, no-store");
    expect((await readFileById(hidden)).status).toBe(404);
    expect((await readFileById(addedLater)).status).toBe(404);

    const opened = new Map(jar);
    jar.clear();
    expect((await readFileById(copied.id)).status).toBe(404);
    for (const [name, value] of opened) jar.set(name, value);

    await logIn();
    expect((await readRule(rule.id)).status).toBe(200);
    expect((await readFileById(addedLater)).status).toBe(200);
  });

  /** A picked logo, as the upload route stores it. */
  async function storeLogo(userId: string | null) {
    const id = randomUUID();
    await writeFile(path.join(uploadRoot, `${id}.png`), "png");
    await prisma.upload.create({
      data: {
        id,
        userId,
        mimeType: "image/png",
        byteLength: 3,
        purpose: "communityAvatar",
      },
    });
    return id;
  }

  it("shows the logo picked for the copy without a login", async () => {
    await openInvitation(invitedRule.id);
    const logo = await storeLogo(null);
    await issueGuestUploadGrantCookie(logo);

    const res = await makeCopy(invitedRule.id, `/api/uploads/${logo}`);
    expect(res.status).toBe(200);
    const copy = await res.json();
    expect(copy).not.toHaveProperty("logoRemoved");
    expect(copy.rule.document.communityAvatarUrl).toBe(`/api/uploads/${logo}`);
    expect(
      await prisma.upload.findUniqueOrThrow({ where: { id: logo } }),
    ).toMatchObject({ ruleId: copy.rule.id, userId: reader.id });
    expect((await readFileById(logo)).status).toBe(200);

    jar.clear();
    expect((await readFileById(logo)).status).toBe(404);
  });

  it.each(["another browser", "the invited account", "another account"])(
    "leaves out a logo from %s, and keeps it closed",
    async (from) => {
      await openInvitation(invitedRule.id);
      const logo = await storeLogo(
        from === "another browser"
          ? null
          : from === "another account"
            ? owner.id
            : reader.id,
      );
      try {
        const res = await makeCopy(invitedRule.id, `/api/uploads/${logo}`);
        expect(res.status).toBe(200);
        const copy = await res.json();
        expect(copy.logoRemoved).toBe(true);
        expect(copy.rule.document).toEqual(document);
        expect(
          (await prisma.upload.findUniqueOrThrow({ where: { id: logo } }))
            .ruleId,
        ).toBeNull();
        expect((await readFileById(logo)).status).toBe(404);
      } finally {
        await prisma.upload.deleteMany({ where: { id: logo } });
      }
    },
  );

  it("opens the files the invited Rule shows, and no others", async () => {
    const shown = await storeFile(invitedRule.id);
    const takenOut = await storeFile(invitedRule.id);
    const inAnotherRule = await storeFile(secondRule.id);
    const showFile = (ruleId: string, fileId: string) =>
      prisma.publishedRule.update({
        where: { id: ruleId },
        data: {
          document: {
            ...document,
            communityAvatarUrl: `/api/uploads/${fileId}`,
          },
        },
      });
    await showFile(invitedRule.id, shown);
    await showFile(secondRule.id, inAnotherRule);
    const answers = async () => {
      const statuses: number[] = [];
      for (const id of [shown, takenOut, inAnotherRule]) {
        statuses.push((await readFileById(id)).status);
      }
      return statuses;
    };

    expect(await answers()).toEqual([404, 404, 404]);
    await openInvitation(invitedRule.id);
    expect(await answers()).toEqual([200, 404, 404]);
    await logIn();
    expect(await answers()).toEqual([200, 404, 404]);
  });

  it("answers the same for a Rule that exists and one that does not", async () => {
    await openInvitation(invitedRule.id);
    const answer = async (res: Response) => {
      const { error } = (await res.json()) as { error: unknown };
      return { status: res.status, error };
    };
    const missing = `missing-${suffix}`;

    for (const id of [strangersRule.id, ownPrivateRule.id]) {
      expect(await answer(await readRule(id))).toEqual(
        await answer(await readRule(missing)),
      );
      expect(await answer(await makeCopy(id))).toEqual(
        await answer(await makeCopy(missing)),
      );
    }
    for (const id of [strangersRule.id, ownPrivateRule.id, missing]) {
      expect(await invitedPage(id)).toBe(
        `page:redirect /login?next=%2Finvite%2F${id}`,
      );
      expect(await rulePage(id)).toBe(
        `page:redirect /login?next=%2Frules%2F${id}`,
      );
    }
  });

  it("tells only this browser the invited address, and not to keep it", async () => {
    expect((await session()).body).toEqual({ user: null });
    await openInvitation(invitedRule.id);

    const { res, body } = await session();

    expect(body).toEqual({ user: null, invitedEmail: reader.email });
    expect(res.headers.get("cache-control")).toBe("private, no-store");
  });

  it("opens both Rules after two invitations to one address", async () => {
    await openInvitation(invitedRule.id);
    await openInvitation(secondRule.id);

    expect(await invitedPage(invitedRule.id)).toBe("shown");
    expect(await invitedPage(secondRule.id)).toBe("shown");
    expect(await storedSessions()).toEqual([
      { kind: "invite", inviteRuleIds: [invitedRule.id, secondRule.id] },
    ]);
  });

  it("drops the first Rule when the next invitation is to another address", async () => {
    await openInvitation(invitedRule.id);
    await openInvitation(secondRule.id, `else-${suffix}@example.org`);

    expect((await readRule(invitedRule.id)).status).toBe(401);
    expect((await readRule(secondRule.id)).status).toBe(200);
    expect(await storedSessions()).toEqual([]);
  });

  it("opens a used link again only in the browser that used it", async () => {
    const token = await openInvitation(invitedRule.id);
    const follow = async () =>
      (await FOLLOW_INVITATION(request("GET", inviteUrl(token)))).headers.get(
        "location",
      );

    expect(await follow()).toBe(`https://x.test/invite/${invitedRule.id}`);
    jar.clear();
    expect(await follow()).toContain("/invite/expired");
  });

  it.each([
    [
      "the invitation is withdrawn",
      () =>
        prisma.ruleStakeholder.deleteMany({
          where: { ruleId: invitedRule.id },
        }),
    ],
    [
      "the Rule is deleted",
      () => prisma.publishedRule.delete({ where: { id: invitedRule.id } }),
    ],
  ])("keeps a copy in the account after %s", async (_name, change) => {
    await openInvitation(invitedRule.id);
    const { rule } = (await (await makeCopy(invitedRule.id)).json()) as {
      rule: { id: string };
    };

    await change();

    expect((await readRule(invitedRule.id)).status).toBe(401);
    expect(await invitedPage(invitedRule.id)).toContain("page:redirect /login");
    await logIn();
    expect((await readRule(rule.id)).status).toBe(200);
    const { rules } = (await (await myRules()).json()) as {
      rules: { id: string; role: string }[];
    };
    expect(rules.map(({ id }) => id).sort()).toEqual(
      [rule.id, ownPrivateRule.id].sort(),
    );
  });

  it("is over once the person logs in, in every tab of that browser", async () => {
    await openInvitation(invitedRule.id);
    expect((await myRules()).status).toBe(401);

    await logIn();

    // An invitation tab left open sends the same cookie as the new tab.
    expect((await myRules()).status).toBe(200);
    expect((await readRule(ownPrivateRule.id)).status).toBe(200);
    expect(await invitedPage(invitedRule.id)).toBe("shown");
    expect((await session()).body).toMatchObject({
      user: { id: reader.id, email: reader.email },
    });
    expect(await storedSessions()).toEqual([
      { kind: "login", inviteRuleIds: [] },
    ]);
  });

  it("leaves a login alone when that person opens an invitation", async () => {
    await logIn();
    await openInvitation(invitedRule.id);

    expect((await myRules()).status).toBe(200);
    expect(await storedSessions()).toEqual([
      { kind: "login", inviteRuleIds: [] },
    ]);
  });

  it("opens nothing for an invitation session from before the list", async () => {
    await openInvitation(invitedRule.id);
    await prisma.session.updateMany({
      where: { userId: reader.id },
      data: { inviteRuleIds: [] },
    });

    expect((await readRule(invitedRule.id)).status).toBe(401);
    expect(await invitedPage(invitedRule.id)).toBe(
      `page:redirect /login?next=%2Finvite%2F${invitedRule.id}`,
    );
  });

  it("becomes a login when the person confirms a new address", async () => {
    await openInvitation(invitedRule.id);
    const token = `change-${randomUUID()}`;
    await prisma.emailChangeToken.create({
      data: {
        userId: reader.id,
        newEmail: `moved-${suffix}@example.org`,
        tokenHash: hashSessionToken(token, PEPPER),
        expiresAt: new Date(Date.now() + 60_000),
      },
    });

    await OPEN_EMAIL_CHANGE_LINK(
      request("POST", `/api/user/email-change/verify?token=${token}`),
    );

    expect((await myRules()).status).toBe(200);
    expect(await storedSessions()).toEqual([
      { kind: "login", inviteRuleIds: [] },
    ]);
  });
});
