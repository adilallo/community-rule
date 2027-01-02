import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RULE_VISIBILITY } from "../../lib/ruleVisibility";

type Row = {
  id: string;
  userId: string | null;
  claimTokenHash: string | null;
  visibility: string;
  shareSlug: string | null;
  exportTokenVersion: number;
  title: string;
  createdAt: Date;
  updatedAt: Date;
};

const store = vi.hoisted(() => ({
  rules: new Map<string, unknown>(),
  cookie: undefined as string | undefined,
  user: null as { id: string; email: string } | null,
  beforeWrite: null as null | (() => void),
}));
const rules = store.rules as Map<string, Row>;

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: () =>
      store.cookie === undefined ? undefined : { value: store.cookie },
  }),
}));

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => true,
  getSessionPepper: () => "a-pepper-for-tests-only",
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: async () => store.user,
}));

vi.mock("../../lib/server/ruleAdmins", () => ({
  isRuleAdmin: () => false,
}));

vi.mock("../../lib/server/publicOrigin", () => ({
  getPublicOrigin: () => "https://communityrule.info",
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    publishedRule: {
      findUnique: async ({ where }: { where: Partial<Row> }) => {
        const [key, value] = Object.entries(where)[0]!;
        for (const row of rules.values()) {
          if (row[key as keyof Row] === value) {
            return { ...row, stakeholders: [] };
          }
        }
        return null;
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: { [K in keyof Row]?: Row[K] | { in: Row[K][] } };
        data: Record<string, unknown>;
      }) => {
        store.beforeWrite?.();
        const row = [...rules.values()].find((candidate) =>
          Object.entries(where).every(([k, v]) => {
            const value = candidate[k as keyof Row];
            return v && typeof v === "object" && "in" in v
              ? (v.in as unknown[]).includes(value)
              : value === v;
          }),
        );
        if (!row) return { count: 0 };
        const { exportTokenVersion, ...rest } = data;
        Object.assign(row, rest);
        if (exportTokenVersion) row.exportTokenVersion += 1;
        return { count: 1 };
      },
    },
  },
}));

import { GET, PATCH } from "../../app/api/rules/[id]/share/route";
import { claimGuestRules } from "../../lib/server/guestRuleClaim";
import { hashRuleClaimToken } from "../../lib/server/hash";

const TOKEN = "token-held-by-the-browser-that-finished-it";
const OTHER_TOKEN = "token-of-a-browser-that-finished-another";
const FINISHED = new Date("2027-04-25T12:00:00.000Z");
const ID = "rule-1";
const ON = { visibility: "shared_by_link", communityAgreed: true };
const OFF = { visibility: "private" };

function addRule(id: string, token: string, over: Partial<Row> = {}): Row {
  const row: Row = {
    id,
    userId: null,
    claimTokenHash: hashRuleClaimToken(token, "a-pepper-for-tests-only"),
    visibility: RULE_VISIBILITY.private,
    shareSlug: null,
    exportTokenVersion: 0,
    title: "Juniper Street Food Share",
    createdAt: FINISHED,
    updatedAt: FINISHED,
    ...over,
  };
  rules.set(id, row);
  return row;
}

const holds = (...tokens: string[]) => {
  store.cookie = JSON.stringify(tokens);
};

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const url = (id: string) => `https://communityrule.info/api/rules/${id}/share`;

let nextIp = 0;
let ip = "";

async function patch(body: unknown, id = ID) {
  const res = await PATCH(
    new NextRequest(url(id), {
      method: "PATCH",
      headers: { "content-type": "application/json", "x-forwarded-for": ip },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    ctx(id),
  );
  return { status: res.status, body: await res.json(), headers: res.headers };
}

async function get(id = ID) {
  const res = await GET(new NextRequest(url(id)), ctx(id));
  return { status: res.status, body: await res.json() };
}

beforeEach(() => {
  rules.clear();
  store.cookie = undefined;
  store.user = null;
  store.beforeWrite = null;
  nextIp += 1;
  ip = `203.0.113.${nextIp}`;
  addRule(ID, TOKEN);
});

describe("the browser that finished a Rule without an account", () => {
  beforeEach(() => holds(TOKEN));

  it("turns the link on, gets its address and last day, and no one's email", async () => {
    const { status, body } = await patch(ON);
    const slug = rules.get(ID)!.shareSlug;

    expect(status).toBe(200);
    expect(slug).toMatch(/^[a-z2-9]{4}-[a-z2-9]{4}$/);
    expect(body.share).toEqual({
      visibility: "shared_by_link",
      shareSlug: slug,
      shareUrl: `https://communityrule.info/r/${slug}`,
      shareUrlDisplay: `communityrule.info/r/${slug}`,
      title: "Juniper Street Food Share",
      copyEnabled: true,
      stopsAt: "2027-05-25T12:00:00.000Z",
    });
    expect((await get()).body).toEqual(body);
  });

  it("must have the community's agreement first", async () => {
    const { status, body } = await patch({ visibility: "shared_by_link" });

    expect(status).toBe(400);
    expect(body.error.message).toBe(
      "Our community agreed to share this Rule is required.",
    );
    expect(rules.get(ID)!.shareSlug).toBeNull();
  });

  it("turns the link off, which stops the old address and its downloads", async () => {
    await patch(ON);
    const { status, body } = await patch(OFF);

    expect(status).toBe(200);
    expect(body.share.shareUrlDisplay).toBeNull();
    expect(rules.get(ID)).toMatchObject({
      visibility: "private",
      shareSlug: null,
      exportTokenVersion: 1,
    });
  });

  it("gets a new address when the link is turned back on", async () => {
    await patch(ON);
    const first = rules.get(ID)!.shareSlug;
    await patch(OFF);
    await patch(ON);

    expect(rules.get(ID)!.shareSlug).not.toBe(first);
  });

  it("keeps the first address when the button is pressed twice", async () => {
    const [a, b] = await Promise.all([patch(ON), patch(ON)]);

    expect(a.body.share.shareSlug).toBe(rules.get(ID)!.shareSlug);
    expect(b.body.share.shareSlug).toBe(rules.get(ID)!.shareSlug);
  });

  it("does not move the date readers see as Last changed", async () => {
    await patch(ON);
    await patch(OFF);

    expect(rules.get(ID)!.updatedAt).toEqual(FINISHED);
  });

  it("cannot put its Rule on the public list", async () => {
    const { status } = await patch({
      visibility: "public_and_featured",
      communityAgreed: true,
    });

    expect(status).toBe(403);
    expect(rules.get(ID)!.visibility).toBe("private");
  });

  it("gives no last day for a Rule an organizer featured", async () => {
    rules.get(ID)!.visibility = RULE_VISIBILITY.public_and_featured;

    expect((await get()).body.share.stopsAt).toBeNull();
  });
});

describe("anyone else who is logged out", () => {
  const attempts: Array<[string, () => void]> = [
    ["no cookie", () => undefined],
    ["the cookie of another Rule", () => holds(OTHER_TOKEN)],
    ["the stored hash as a cookie", () => holds(rules.get(ID)!.claimTokenHash!)],
    ["a cookie that is not JSON", () => (store.cookie = TOKEN)],
    ["a cookie holding an object", () => (store.cookie = '{"0":"x"}')],
    ["a cookie holding nulls", () => (store.cookie = "[null,[],{}]")],
    ["an empty token", () => holds("")],
  ];

  it.each(attempts)("gets a 401 with %s", async (_name, setUp) => {
    addRule("rule-2", OTHER_TOKEN);
    rules.get(ID)!.visibility = RULE_VISIBILITY.shared_by_link;
    rules.get(ID)!.shareSlug = "k7f2-9qxm";
    setUp();

    expect((await get()).status).toBe(401);
    expect((await patch(OFF)).status).toBe(401);
    expect((await patch(ON)).status).toBe(401);
    expect(rules.get(ID)!.shareSlug).toBe("k7f2-9qxm");
  });

  it("cannot tell a Rule that exists from one that does not", async () => {
    holds(OTHER_TOKEN);
    for (const body of [ON, OFF, "{not json", { visibility: "everyone" }]) {
      const there = await patch(body);
      const missing = await patch(body, "no-such-rule");
      expect(there.status).toBe(401);
      expect(missing.status).toBe(401);
      expect(there.body).toEqual(missing.body);
    }
    expect(await get()).toEqual(await get("no-such-rule"));
  });

  it("gets a 401 for a Rule nobody owns and no browser can claim", async () => {
    rules.get(ID)!.claimTokenHash = null;
    holds(TOKEN);

    expect((await patch(ON)).status).toBe(401);
  });
});

describe("after the first browser logs in", () => {
  const login = () =>
    claimGuestRules(
      "user-1",
      [hashRuleClaimToken(TOKEN, "a-pepper-for-tests-only")],
      [ID],
    );

  it("keeps the link, and only the account can change it", async () => {
    holds(TOKEN);
    await patch(ON);
    const slug = rules.get(ID)!.shareSlug;
    await login();

    expect(rules.get(ID)).toMatchObject({
      userId: "user-1",
      visibility: "shared_by_link",
      shareSlug: slug,
    });
    // Logged out again, with the old cookie put back.
    expect((await get()).status).toBe(401);
    expect((await patch(OFF)).status).toBe(401);
    expect(rules.get(ID)!.shareSlug).toBe(slug);

    store.user = { id: "user-1", email: "owner@example.org" };
    expect((await get()).body.share.shareSlug).toBe(slug);
  });

  it("does not let a request already under way change the account's Rule", async () => {
    holds(TOKEN);
    store.beforeWrite = () => {
      rules.get(ID)!.userId = "user-1";
      rules.get(ID)!.claimTokenHash = null;
    };

    expect((await patch(ON)).status).toBe(401);
    expect(rules.get(ID)).toMatchObject({
      visibility: "private",
      shareSlug: null,
    });
  });

  it("answers a logged in stranger who holds the cookie as before", async () => {
    holds(TOKEN);
    store.user = { id: "user-2", email: "stranger@example.org" };

    expect((await get()).status).toBe(403);
    expect((await patch(ON)).status).toBe(403);
  });
});

describe("sixty links a day from one address", () => {
  it("refuses the sixty-first, still turns links off, and leaves others alone", async () => {
    holds(TOKEN);
    for (let i = 0; i < 60; i += 1) {
      expect((await patch(ON)).status).toBe(200);
      expect((await patch(OFF)).status).toBe(200);
    }

    const refused = await patch(ON);
    expect(refused.status).toBe(429);
    expect(refused.body.error.code).toBe("rate_limited");
    expect(Number(refused.headers.get("retry-after"))).toBeGreaterThan(86_000);
    expect(rules.get(ID)!.shareSlug).toBeNull();

    rules.get(ID)!.visibility = RULE_VISIBILITY.shared_by_link;
    expect((await patch(OFF)).status).toBe(200);

    ip = "198.51.100.7";
    expect((await patch(ON)).status).toBe(200);
  });

  it("does not count strangers, missing agreement or a link already on", async () => {
    for (let i = 0; i < 61; i += 1) await patch(ON);
    holds(TOKEN);
    for (let i = 0; i < 61; i += 1) {
      await patch({ visibility: "shared_by_link" });
    }
    for (let i = 0; i < 61; i += 1) {
      expect((await patch(ON)).status).toBe(200);
    }
  });
});
