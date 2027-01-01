import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => true,
  getSessionPepper: () => "pepper",
}));

const accounts = vi.hoisted(() => new Set<string>());
vi.mock("../../lib/server/db", () => ({
  prisma: {
    user: {
      findUnique: async ({ where }: { where: { email: string } }) =>
        accounts.has(where.email) ? { email: where.email } : null,
    },
    $executeRaw: async () => 1,
    $transaction: (writes: unknown[]) => Promise.all(writes),
    magicLinkToken: {
      deleteMany: vi.fn(async () => ({ count: 0 })),
      create: vi.fn(async () => ({ id: "row", createdAt: new Date() })),
    },
  },
}));

vi.mock("../../lib/server/mail", () => ({
  sendMagicLinkEmail: vi.fn(async () => undefined),
  sendSaveProgressEmail: vi.fn(async () => undefined),
}));

vi.mock("../../lib/server/guestRuleClaim", () => ({
  snapshotGuestClaimHashesFromCookie: vi.fn(async () => []),
}));

import { POST } from "../../app/api/auth/magic-link/request/route";
import { prisma } from "../../lib/server/db";
import {
  LOGIN_LINKS_IP_PER_HOUR,
  LOGIN_LINKS_IP_PER_MINUTE,
} from "../../lib/server/loginLinkLimits";
import {
  sendMagicLinkEmail,
  sendSaveProgressEmail,
} from "../../lib/server/mail";

function request(email: string, ip: string, body: object = {}) {
  return POST(
    new NextRequest("https://x.test/api/auth/magic-link/request", {
      method: "POST",
      body: JSON.stringify({ email, ...body }),
      headers: { "content-type": "application/json", "x-forwarded-for": ip },
    }),
    undefined,
  );
}

let addresses = 0;

/** Ask for `count` links, each for a new address. Every one must go out. */
async function fill(ip: string, count: number) {
  for (let i = 0; i < count; i += 1) {
    const response = await request(`room-${addresses++}@example.com`, ip);
    expect(response.status).toBe(200);
  }
}

async function detailsOf(response: Response) {
  expect(response.status).toBe(429);
  return ((await response.json()) as { details: Record<string, unknown> })
    .details;
}

describe("the limit for one network, with the real limiter", () => {
  let started: number;
  const at = (seconds: number) => vi.setSystemTime(started + seconds * 1000);

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    started = Date.now();
    vi.setSystemTime(started);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.mocked(sendMagicLinkEmail).mockClear();
  });

  it("gives a whole room its links within a minute, then says how long to wait", async () => {
    const room = "10.0.0.1";
    await fill(room, 1);
    at(20);
    await fill(room, LOGIN_LINKS_IP_PER_MINUTE - 1);
    expect(sendMagicLinkEmail).toHaveBeenCalledTimes(LOGIN_LINKS_IP_PER_MINUTE);

    at(30);
    const refused = await request("late@example.com", room);
    expect(refused.headers.get("retry-after")).toBe("30");
    expect(await detailsOf(refused)).toEqual({
      retryAfterMs: 30_000,
      limit: "network",
    });
    expect(sendMagicLinkEmail).toHaveBeenCalledTimes(LOGIN_LINKS_IP_PER_MINUTE);

    at(60);
    expect((await request("late@example.com", room)).status).toBe(200);
  });

  it("stops after an hour's worth, and names the longer wait", async () => {
    const room = "10.0.0.2";
    let sent = 0;
    let minute = 0;
    while (sent < LOGIN_LINKS_IP_PER_HOUR) {
      const count = Math.min(
        LOGIN_LINKS_IP_PER_MINUTE,
        LOGIN_LINKS_IP_PER_HOUR - sent,
      );
      at(minute * 60);
      await fill(room, count);
      sent += count;
      minute += 1;
    }
    const passed = (minute - 1) * 60;
    expect(await detailsOf(await request("late@example.com", room))).toEqual({
      retryAfterMs: (3600 - passed) * 1000,
      limit: "network",
    });
    at(3600);
    expect((await request("late@example.com", room)).status).toBe(200);
  });

  it("does not spend an address's turn when the network is refused", async () => {
    await fill("10.0.0.3", LOGIN_LINKS_IP_PER_MINUTE);
    expect((await request("second@example.com", "10.0.0.3")).status).toBe(429);
    expect((await request("second@example.com", "10.0.0.4")).status).toBe(200);
  });

  it("does not spend the network's turn when the address is refused", async () => {
    const room = "10.0.0.5";
    expect((await request("third@example.com", "10.0.0.6")).status).toBe(200);
    await fill(room, LOGIN_LINKS_IP_PER_MINUTE - 1);
    const refused = await request("third@example.com", room);
    expect(await detailsOf(refused)).toEqual({ retryAfterMs: 60_000 });
    await fill(room, 1);
    expect((await request("late@example.com", room)).status).toBe(429);
  });

  it("names the address when both would refuse", async () => {
    const room = "10.0.0.7";
    expect((await request("fifth@example.com", room)).status).toBe(200);
    await fill(room, LOGIN_LINKS_IP_PER_MINUTE - 1);
    const refused = await request("fifth@example.com", room);
    expect(await detailsOf(refused)).not.toHaveProperty("limit");
  });
});

describe("a draft sent along with a login link", () => {
  const people = Array.from({ length: 300 }, (_, i) => `p${i}@example.org`);
  const withList = (email: string, stakeholderEmails: string[]) =>
    request(email, "10.0.9.1", { draft: { title: "T", stakeholderEmails } });

  it("may invite 300 people beside refused addresses and the person's own, not 301", async () => {
    const refused = await withList("own@example.com", [
      ...people,
      "one-more@example.org",
    ]);
    expect(refused.status).toBe(400);
    expect((await refused.json()).error.message).toBe(
      "You can invite up to 300 people to a Rule. Ask an organizer if your community needs more.",
    );

    // The refusal spent neither wait.
    const sent = await withList("own@example.com", [
      "own@example.com",
      "<dev@example.org>",
      ...people,
    ]);
    expect(sent.status).toBe(200);
  });
});

/** Ways to write one address around its plain form. */
const WAYS_TO_WRITE: ((_name: string) => string)[] = [
  (name) => `${name}@example.org`,
  (name) => `<${name}@example.org>`,
  (name) => `a<${name}@example.org>`,
  (name) => `"a"<${name}@example.org>`,
  (name) => `"${name}"@example.org`,
  (name) => `(a)${name}@example.org`,
  (name) => `${name}(a)@example.org`,
  (name) => `${name}@example.org(a)`,
  (name) => `${name}@example.org,`,
  (name) => `,${name}@example.org`,
  (name) => `${name}@example.org;`,
  (name) => `a:${name}@example.org;`,
  (name) => `${name}@example.org.`,
];

describe("one address, however it is written", () => {
  const sent = () => vi.mocked(sendMagicLinkEmail).mock.calls.length;

  beforeEach(() => {
    vi.mocked(sendMagicLinkEmail).mockClear();
  });

  afterEach(() => {
    vi.useRealTimers();
    accounts.clear();
  });

  it("gets one email in a minute", async () => {
    for (const [index, write] of WAYS_TO_WRITE.entries()) {
      await request(write("sol"), `10.2.0.${index}`);
    }
    expect(vi.mocked(sendMagicLinkEmail).mock.calls.map(([to]) => to)).toEqual([
      "sol@example.org",
    ]);
  });

  it("gets a link only in its plain form", async () => {
    for (const [index, write] of WAYS_TO_WRITE.slice(1).entries()) {
      const refused = await request(write("mara"), `10.2.1.${index}`);
      expect(refused.status).toBe(400);
      expect(await refused.json()).toMatchObject({
        details: { field: "email" },
      });
    }
    expect(sent()).toBe(0);
    const spaced = await request("  Mara@Example.ORG ", "10.2.1.99");
    expect(spaced.status).toBe(200);
  });

  it("uses the same check for an existing account", async () => {
    accounts.add("josé@example.org");
    expect((await request(" JOSÉ@example.org", "10.2.2.1")).status).toBe(400);
    expect(sent()).toBe(0);
  });

  it("answers by the address alone", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const created = vi.mocked(prisma.magicLinkToken.create);
    const answer = async (email: string) => {
      const response = await request(email, "10.2.3.1");
      return { status: response.status, body: await response.text() };
    };
    const refused = [
      "josé@example.org",
      ...WAYS_TO_WRITE.slice(1).map((w) => w("ines")),
    ];
    created.mockClear();

    for (const email of [...refused, "ines@example.org"]) {
      const before = await answer(email);
      accounts.add(email);
      // Past the address's own wait.
      vi.setSystemTime(Date.now() + 60_000);
      expect(await answer(email)).toEqual(before);
      const isRefused = refused.includes(email);
      expect(before.status).toBe(isRefused ? 400 : 200);
      expect(sent()).toBe(isRefused ? 0 : 2);
      expect(created).toHaveBeenCalledTimes(isRefused ? 0 : 2);
    }
  });
});

describe("the wait between two emails to one address", () => {
  let ip = 0;
  let person = 0;
  let email: string;
  let started: number;

  /** Seconds since the test began. */
  const at = (seconds: number) => vi.setSystemTime(started + seconds * 1000);
  /** Every request from its own network, so only the address is counted. */
  const network = () => `10.1.${Math.floor(ip / 250)}.${ip++ % 250}`;
  const login = (from = network(), to = email) => request(to, from);
  const save = (from = network(), to = email) =>
    request(to, from, {
      next: "/create/review?syncDraft=1&draftSave=save-1",
      draft: { title: "Fern Street Garden", communitySaveEmail: to },
    });
  const waitOf = async (response: Response) =>
    ((await response.json()) as { details: { retryAfterMs: number } }).details
      .retryAfterMs;

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    // Later than any time the limiter has seen, so nothing carries over.
    started = Date.now() + (person + 1) * 3_600_000;
    vi.setSystemTime(started);
    person += 1;
    email = `person-${person}@example.com`;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.mocked(sendMagicLinkEmail).mockReset();
    vi.mocked(sendSaveProgressEmail).mockReset();
  });

  it("is a minute for Log in", async () => {
    expect((await login()).status).toBe(200);
    at(30);
    const refused = await login();
    expect(refused.status).toBe(429);
    expect(await waitOf(refused)).toBe(30_000);
    at(60);
    expect((await login()).status).toBe(200);
  });

  it("is half a minute for one save, then a minute again", async () => {
    expect((await save()).status).toBe(200);
    at(29);
    const refused = await save();
    expect(refused.status).toBe(429);
    expect(await waitOf(refused)).toBe(1_000);
    at(30);
    expect((await save()).status).toBe(200);
    at(60);
    const second = await save();
    expect(second.status).toBe(429);
    expect(await waitOf(second)).toBe(30_000);
    at(90);
    expect((await save()).status).toBe(200);
    // Fifteen minutes from the early one.
    at(30 + 15 * 60 - 1);
    expect((await save()).status).toBe(200);
    at(30 + 15 * 60 + 29);
    expect((await save()).status).toBe(200);
  });

  it("starts over for Log in after an early save", async () => {
    await save();
    at(30);
    expect((await save()).status).toBe(200);
    at(89);
    expect((await login()).status).toBe(429);
    at(90);
    expect((await login()).status).toBe(200);
  });

  it("does not let Log in send early or use up the early save", async () => {
    await save();
    at(30);
    expect((await login()).status).toBe(429);
    expect((await save()).status).toBe(200);
  });

  it("gives a login no early send for naming only half of a save", async () => {
    await login();
    at(30);
    const next = "/create/review?syncDraft=1";
    expect((await request(email, network(), { next })).status).toBe(429);
  });

  it("counts each address on its own", async () => {
    await save();
    await save(network(), `other-${email}`);
    at(30);
    expect((await save()).status).toBe(200);
    expect((await save(network(), `other-${email}`)).status).toBe(200);
  });

  it("keeps the early save when the network is refused", async () => {
    await save();
    at(30);
    const shared = network();
    await fill(shared, LOGIN_LINKS_IP_PER_MINUTE);
    at(31);
    expect((await save(shared)).status).toBe(429);
    expect((await save()).status).toBe(200);
  });

  it("lets a save whose email failed try again at once", async () => {
    await save();
    at(30);
    const home = network();
    vi.mocked(sendSaveProgressEmail).mockRejectedValueOnce(new Error("down"));
    expect((await save(home)).status).toBe(502);
    at(31);
    expect((await save(home)).status).toBe(200);
    // The failed one and its second try are one early save together.
    at(61);
    expect((await save(home)).status).toBe(429);
  });

  it("keeps Log in waiting the full minute after any failed email", async () => {
    vi.mocked(sendMagicLinkEmail).mockRejectedValueOnce(new Error("down"));
    expect((await login()).status).toBe(502);
    at(59);
    expect((await login()).status).toBe(429);
    at(60);
    vi.mocked(sendSaveProgressEmail).mockRejectedValueOnce(new Error("down"));
    expect((await save()).status).toBe(502);
    at(119);
    expect((await login()).status).toBe(429);
    at(120);
    expect((await login()).status).toBe(200);
  });
});
