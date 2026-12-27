import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => true,
  getSessionPepper: () => "pepper",
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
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

describe("magic link request limits, with the real limiter", () => {
  it("does not spend an address's turn when the network is refused", async () => {
    expect((await request("first@example.com", "10.0.0.1")).status).toBe(200);
    expect((await request("second@example.com", "10.0.0.1")).status).toBe(429);
    expect((await request("second@example.com", "10.0.0.2")).status).toBe(200);
  });

  it("does not spend the network's turn when the address is refused", async () => {
    expect((await request("third@example.com", "10.0.1.1")).status).toBe(200);
    expect((await request("third@example.com", "10.0.1.2")).status).toBe(429);
    expect((await request("fourth@example.com", "10.0.1.2")).status).toBe(200);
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
    await login(shared, `other-${email}`);
    at(31);
    expect((await save(shared)).status).toBe(429);
    expect((await save()).status).toBe(200);
  });

  it("lets a save whose email failed try again, but not at once from one network", async () => {
    await save();
    at(30);
    const home = network();
    vi.mocked(sendSaveProgressEmail).mockRejectedValueOnce(new Error("down"));
    expect((await save(home)).status).toBe(502);
    at(35);
    const refused = await save(home);
    expect(refused.status).toBe(429);
    expect(await waitOf(refused)).toBe(15_000);
    at(50);
    expect((await save(home)).status).toBe(200);
    // The failed one and its second try are one early save together.
    at(80);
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
