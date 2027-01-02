import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const getSessionMock = vi.fn();
const claimMock = vi.fn();
const setPendingMock = vi.fn();
const findMock = vi.fn();
const readCookieMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
}));

vi.mock("../../lib/server/session", () => ({
  getSession: () => getSessionMock(),
  setPendingGuestClaimHashes: (...args: unknown[]) => setPendingMock(...args),
}));

vi.mock("../../lib/server/guestRuleClaim", () => ({
  PENDING_GUEST_RULES_MAX: 16,
  claimGuestRules: (...args: unknown[]) => claimMock(...args),
  findGuestRules: (...args: unknown[]) => findMock(...args),
  listGuestRulesByClaimHashes: async (...args: unknown[]) =>
    (await findMock(...args)).map(({ id, title }: FoundRule) => ({
      id,
      title,
    })),
  readGuestClaimHashesFromCookie: () => readCookieMock(),
}));

import { GET, POST, PUT } from "../../app/api/auth/guest-claims/route";

type FoundRule = { id: string; title: string; claimTokenHash: string };

const found = (...numbers: number[]): FoundRule[] =>
  numbers.map((n) => ({
    id: `r${n}`,
    title: `Guest Rule ${n}`,
    claimTokenHash: `hash-${n}`,
  }));

function logIn(...pendingGuestClaimHashes: string[]) {
  getSessionMock.mockResolvedValue({
    user: { id: "u1", email: "a@b.c" },
    tokenHash: "th",
    pendingGuestClaimHashes,
  });
}

function send(
  route: typeof POST,
  method: string,
  body?: unknown,
  shownAccount?: string,
) {
  return route(
    new NextRequest("https://x.test/api/auth/guest-claims", {
      method,
      headers: {
        "content-type": "application/json",
        ...(shownAccount ? { "X-Shown-Account": shownAccount } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    }),
    undefined,
  );
}
const post = (body: unknown, shownAccount?: string) =>
  send(POST, "POST", body, shownAccount);
const put = (shownAccount?: string) =>
  send(PUT, "PUT", undefined, shownAccount);

beforeEach(() => {
  for (const mock of [
    isDatabaseConfiguredMock,
    getSessionMock,
    claimMock,
    setPendingMock,
    findMock,
    readCookieMock,
  ]) {
    mock.mockReset();
  }
  isDatabaseConfiguredMock.mockReturnValue(true);
  findMock.mockResolvedValue([]);
  readCookieMock.mockResolvedValue([]);
  setPendingMock.mockResolvedValue(undefined);
});

describe("GET /api/auth/guest-claims", () => {
  it("lists the pending Rules and attaches none", async () => {
    logIn("hash-1");
    findMock.mockResolvedValue(found(1));
    const res = await GET(
      new NextRequest("https://x.test/api/auth/guest-claims"),
      undefined,
    );
    expect(await res.json()).toEqual({
      pendingGuestRules: [{ id: "r1", title: "Guest Rule 1" }],
    });
    expect(claimMock).not.toHaveBeenCalled();
  });
});

describe("POST /api/auth/guest-claims", () => {
  it("attaches the Rules the page names and clears the list", async () => {
    logIn("hash-1", "hash-2");
    claimMock.mockResolvedValue(2);
    const res = await post({ action: "attach", ruleIds: ["r1", "r2"] });
    expect(await res.json()).toEqual({ ok: true, claimed: 2 });
    expect(claimMock).toHaveBeenCalledWith(
      "u1",
      ["hash-1", "hash-2"],
      ["r1", "r2"],
    );
    expect(setPendingMock).toHaveBeenCalledWith("th", []);
  });

  it("declines without attaching", async () => {
    logIn("hash-1");
    findMock.mockResolvedValue(found(1));
    const res = await post({ action: "decline", ruleIds: ["r1"] });
    expect(res.status).toBe(200);
    expect(claimMock).not.toHaveBeenCalled();
    expect(setPendingMock).toHaveBeenCalledWith("th", []);
  });

  it.each(["attach", "decline"])(
    "leaves a Rule the page did not name on the list: %s",
    async (action) => {
      logIn("hash-1", "hash-2");
      claimMock.mockResolvedValue(1);
      findMock.mockResolvedValue(found(1, 2));
      await post({ action, ruleIds: ["r1"] });
      expect(setPendingMock).toHaveBeenCalledWith("th", ["hash-2"]);
    },
  );

  it.each([
    ["no Rules", { action: "attach" }],
    ["an empty list", { action: "attach", ruleIds: [] }],
    [
      "too many Rules",
      { action: "attach", ruleIds: Array.from({ length: 17 }, String) },
    ],
  ])("changes nothing with %s", async (_name, body) => {
    logIn("hash-1");
    expect((await post(body)).status).toBe(400);
    expect(claimMock).not.toHaveBeenCalled();
    expect(setPendingMock).not.toHaveBeenCalled();
  });

  it.each([
    ["another account", "u2", 409],
    ["the account that is logged in", "u1", 200],
  ])(
    "applies only to the account the page shows: %s",
    async (_name, shownAccount, status) => {
      logIn("hash-1");
      claimMock.mockResolvedValue(1);
      const res = await post(
        { action: "attach", ruleIds: ["r1"] },
        shownAccount,
      );
      expect(res.status).toBe(status);
      const calls = status === 200 ? 1 : 0;
      expect(claimMock).toHaveBeenCalledTimes(calls);
      expect(setPendingMock).toHaveBeenCalledTimes(calls);
    },
  );
});

describe("PUT /api/auth/guest-claims", () => {
  it("adds this browser's Rules to the list, each once, and returns them", async () => {
    logIn("hash-1", "hash-2");
    readCookieMock.mockResolvedValue(["hash-2", "hash-3", "hash-4"]);
    findMock.mockResolvedValue(found(2, 3));
    const res = await put("u1");
    expect(findMock).toHaveBeenCalledWith(["hash-2", "hash-3", "hash-4"]);
    expect(setPendingMock).toHaveBeenCalledWith("th", [
      "hash-1",
      "hash-2",
      "hash-3",
    ]);
    expect(await res.json()).toEqual({
      rules: [
        { id: "r2", title: "Guest Rule 2" },
        { id: "r3", title: "Guest Rule 3" },
      ],
    });
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(claimMock).not.toHaveBeenCalled();
  });

  it("leaves the list alone when this browser holds none", async () => {
    logIn("hash-1");
    expect(await (await put("u1")).json()).toEqual({ rules: [] });
    expect(setPendingMock).not.toHaveBeenCalled();
  });

  it("only lists them when nobody is logged in", async () => {
    getSessionMock.mockResolvedValue(null);
    findMock.mockResolvedValue(found(1));
    expect(await (await put("u1")).json()).toEqual({
      rules: [{ id: "r1", title: "Guest Rule 1" }],
    });
    expect(setPendingMock).not.toHaveBeenCalled();
  });

  it("applies only to the account the page shows", async () => {
    logIn();
    findMock.mockResolvedValue(found(1));
    const res = await put("u2");
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({
      error: { code: "other_account" },
    });
    expect(setPendingMock).not.toHaveBeenCalled();
  });

  it("answers with an error when it cannot read them", async () => {
    logIn("hash-1");
    readCookieMock.mockRejectedValue(new Error("no pepper"));
    expect((await put("u1")).status).toBe(500);
    expect(setPendingMock).not.toHaveBeenCalled();
  });
});
