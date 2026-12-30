import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const findUniqueMock = vi.fn();
const updateMock = vi.fn();
const lockMock = vi.fn();
const addressCountMock = vi.fn();
const upsertMock = vi.fn();
const getSessionMock = vi.fn();
const getInviteSessionMock = vi.fn();
const createSessionMock = vi.fn();
const setCookieMock = vi.fn();

vi.mock("../../lib/server/db", () => ({
  prisma: {
    $transaction: (change: (_tx: object) => Promise<unknown>) =>
      change({
        $queryRaw: async () => lockMock(),
        user: { count: (...args: unknown[]) => addressCountMock(...args) },
        ruleStakeholder: {
          updateMany: (...args: unknown[]) => updateMock(...args),
        },
      }),
    ruleStakeholder: {
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
    },
    user: {
      upsert: (...args: unknown[]) => upsertMock(...args),
    },
  },
}));

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => true,
  getSessionPepper: () => "pepper",
}));

vi.mock("../../lib/server/hash", () => ({
  hashSessionToken: (t: string) => `h-${t}`,
}));

vi.mock("../../lib/server/session", () => ({
  getSession: () => getSessionMock(),
  getInviteSession: () => getInviteSessionMock(),
  createSessionForUser: (...args: unknown[]) => createSessionMock(...args),
  setSessionCookie: (...args: unknown[]) => setCookieMock(...args),
}));

import { GET, POST } from "../../app/api/invites/rule-stakeholder/verify/route";

beforeEach(() => {
  findUniqueMock.mockReset();
  updateMock.mockReset();
  lockMock
    .mockReset()
    .mockReturnValue([{ id: "u1", userId: "owner-1", deletingSince: null }]);
  addressCountMock.mockReset().mockResolvedValue(1);
  upsertMock.mockReset();
  getSessionMock.mockReset();
  getInviteSessionMock.mockReset().mockResolvedValue(null);
  createSessionMock.mockReset();
  setCookieMock.mockReset();
});

describe("GET /api/invites/rule-stakeholder/verify", () => {
  it("redirects a valid token to the confirm page without spending it", async () => {
    getSessionMock.mockResolvedValue(null);
    findUniqueMock.mockResolvedValue({
      id: "st1",
      email: "inv@example.com",
      ruleId: "rule-1",
      inviteExpiresAt: new Date(Date.now() + 60_000),
      acceptedAt: null,
    });
    const token = "x".repeat(12);

    const res = await GET(
      new NextRequest(
        `https://x.test/api/invites/rule-stakeholder/verify?token=${token}`,
      ),
    );

    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/invite/confirm");
    expect(res.headers.get("location")).toContain(`token=${token}`);
    expect(upsertMock).not.toHaveBeenCalled();
    expect(updateMock).not.toHaveBeenCalled();
    expect(setCookieMock).not.toHaveBeenCalled();
  });

  it("redirects to login when another user is already signed in", async () => {
    getSessionMock.mockResolvedValue({
      user: { id: "u-other", email: "other@example.com" },
    });
    findUniqueMock.mockResolvedValue({
      id: "st1",
      email: "inv@example.com",
      ruleId: "rule-1",
      inviteExpiresAt: new Date(Date.now() + 60_000),
      acceptedAt: null,
    });

    const res = await GET(
      new NextRequest(
        `https://x.test/api/invites/rule-stakeholder/verify?token=${"y".repeat(12)}`,
      ),
    );

    const location = res.headers.get("location") ?? "";
    expect(location).toContain("error=stakeholder_wrong_account");
    expect(decodeURIComponent(location)).not.toContain("@");
    expect(location).toContain("next=");
    expect(decodeURIComponent(location)).toContain("/invite/confirm?token=");
    expect(upsertMock).not.toHaveBeenCalled();
  });

  it("redirects expired tokens to the expired invitation page", async () => {
    getSessionMock.mockResolvedValue(null);
    findUniqueMock.mockResolvedValue({
      id: "st1",
      email: "inv@example.com",
      ruleId: "rule-1",
      inviteExpiresAt: new Date(Date.now() - 60_000),
      acceptedAt: null,
    });
    const token = "z".repeat(12);

    const res = await GET(
      new NextRequest(
        `https://x.test/api/invites/rule-stakeholder/verify?token=${token}`,
      ),
    );

    expect(res.headers.get("location")).toContain("/invite/expired");
    expect(res.headers.get("location")).toContain(`token=${token}`);
    expect(upsertMock).not.toHaveBeenCalled();
  });

  it("keeps copy=1 on the confirm page after a valid token", async () => {
    getSessionMock.mockResolvedValue(null);
    findUniqueMock.mockResolvedValue({
      id: "st1",
      email: "inv@example.com",
      ruleId: "rule-1",
      inviteExpiresAt: new Date(Date.now() + 60_000),
      acceptedAt: null,
    });

    const res = await GET(
      new NextRequest(
        `https://x.test/api/invites/rule-stakeholder/verify?token=${"x".repeat(12)}&copy=1`,
      ),
    );

    expect(res.headers.get("location")).toContain("/invite/confirm");
    expect(res.headers.get("location")).toContain("copy=1");
    expect(setCookieMock).not.toHaveBeenCalled();
  });

  it("opens the Rule when a used link is opened by the signed-in invitee", async () => {
    getSessionMock.mockResolvedValue({
      user: { id: "u1", email: "inv@example.com" },
    });
    findUniqueMock.mockResolvedValue({
      id: "st1",
      email: "inv@example.com",
      ruleId: "rule-1",
      inviteExpiresAt: null,
      acceptedAt: new Date(),
    });

    const res = await GET(
      new NextRequest(
        `https://x.test/api/invites/rule-stakeholder/verify?token=${"x".repeat(12)}`,
      ),
    );

    expect(res.headers.get("location")).toContain("/invite/rule-1");
    expect(upsertMock).not.toHaveBeenCalled();
    expect(setCookieMock).not.toHaveBeenCalled();
  });

  it("leaves the invite unspent after two scanner GETs so POST can still spend it", async () => {
    getSessionMock.mockResolvedValue(null);
    findUniqueMock.mockResolvedValue({
      id: "st1",
      email: "inv@example.com",
      ruleId: "rule-1",
      inviteExpiresAt: new Date(Date.now() + 60_000),
      acceptedAt: null,
    });
    const token = "x".repeat(12);
    const scannerGet = () =>
      GET(
        new NextRequest(
          `https://x.test/api/invites/rule-stakeholder/verify?token=${token}`,
          {
            headers: {
              "user-agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Microsoft Office Outlook",
            },
          },
        ),
      );

    const first = await scannerGet();
    const second = await scannerGet();
    expect(first.headers.get("location")).toContain("/invite/confirm");
    expect(second.headers.get("location")).toContain("/invite/confirm");
    expect(upsertMock).not.toHaveBeenCalled();
    expect(updateMock).not.toHaveBeenCalled();
    expect(setCookieMock).not.toHaveBeenCalled();

    upsertMock.mockResolvedValue({ id: "u1", email: "inv@example.com" });
    updateMock.mockResolvedValue({ count: 1 });
    createSessionMock.mockResolvedValue({
      token: "sess",
      expiresAt: new Date(),
    });
    const post = await POST(
      new NextRequest(
        `https://x.test/api/invites/rule-stakeholder/verify?token=${token}`,
        { method: "POST" },
      ),
    );
    expect(post.status).toBe(303);
    expect(post.headers.get("location")).toContain("/invite/rule-1");
    expect(updateMock).toHaveBeenCalled();
  });

  it("looks at the link again when the invitation was just taken off the list", async () => {
    getSessionMock.mockResolvedValue(null);
    findUniqueMock.mockResolvedValue({
      id: "st1",
      email: "inv@example.com",
      ruleId: "rule-1",
      inviteExpiresAt: new Date(Date.now() + 60_000),
      acceptedAt: null,
    });
    upsertMock.mockResolvedValue({ id: "u1", email: "inv@example.com" });
    updateMock.mockResolvedValue({ count: 0 });
    const url = `https://x.test/api/invites/rule-stakeholder/verify?token=${"x".repeat(12)}`;

    const res = await POST(new NextRequest(url, { method: "POST" }));

    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toBe(url);
    expect(createSessionMock).not.toHaveBeenCalled();
    expect(setCookieMock).not.toHaveBeenCalled();
  });

  it("sends a used link to the expired screen when the invitee is signed out", async () => {
    getSessionMock.mockResolvedValue(null);
    findUniqueMock.mockResolvedValue({
      id: "st1",
      email: "inv@example.com",
      ruleId: "rule-1",
      inviteExpiresAt: null,
      acceptedAt: new Date(),
    });
    const token = "z".repeat(12);

    const res = await GET(
      new NextRequest(
        `https://x.test/api/invites/rule-stakeholder/verify?token=${token}`,
      ),
    );

    expect(res.headers.get("location")).toContain("/invite/expired");
    expect(res.headers.get("location")).toContain(`token=${token}`);
    expect(upsertMock).not.toHaveBeenCalled();
  });
});

describe("POST /api/invites/rule-stakeholder/verify", () => {
  it("spends a valid token, keeps the hash, and redirects to the Rule", async () => {
    getSessionMock.mockResolvedValue(null);
    findUniqueMock.mockResolvedValue({
      id: "st1",
      email: "inv@example.com",
      ruleId: "rule-1",
      inviteExpiresAt: new Date(Date.now() + 60_000),
      acceptedAt: null,
    });
    upsertMock.mockResolvedValue({ id: "u1", email: "inv@example.com" });
    updateMock.mockResolvedValue({ count: 1 });
    createSessionMock.mockResolvedValue({
      token: "sess",
      expiresAt: new Date(),
    });

    const res = await POST(
      new NextRequest(
        `https://x.test/api/invites/rule-stakeholder/verify?token=${"x".repeat(12)}`,
        { method: "POST" },
      ),
    );

    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toContain("/invite/rule-1");
    expect(createSessionMock).toHaveBeenCalledWith("u1", {
      inviteRuleIds: ["rule-1"],
    });
    expect(setCookieMock).toHaveBeenCalled();
    expect(updateMock).toHaveBeenCalledWith({
      where: { id: "st1", OR: [{ userId: null }, { userId: "u1" }] },
      data: {
        userId: "u1",
        acceptedAt: expect.any(Date),
        sendingAt: null,
      },
    });
  });

  it("keeps copy=1 on the invited view after confirm", async () => {
    getSessionMock.mockResolvedValue(null);
    findUniqueMock.mockResolvedValue({
      id: "st1",
      email: "inv@example.com",
      ruleId: "rule-1",
      inviteExpiresAt: new Date(Date.now() + 60_000),
      acceptedAt: null,
    });
    upsertMock.mockResolvedValue({ id: "u1", email: "inv@example.com" });
    updateMock.mockResolvedValue({ count: 1 });
    createSessionMock.mockResolvedValue({
      token: "sess",
      expiresAt: new Date(),
    });

    const res = await POST(
      new NextRequest(
        `https://x.test/api/invites/rule-stakeholder/verify?token=${"x".repeat(12)}&copy=1`,
        { method: "POST" },
      ),
    );

    expect(res.headers.get("location")).toContain("/invite/rule-1");
    expect(res.headers.get("location")).toContain("copy=1");
  });

  it("keeps a login session for that email instead of issuing an invite session", async () => {
    getSessionMock.mockResolvedValue({
      user: { id: "u1", email: "inv@example.com" },
    });
    findUniqueMock.mockResolvedValue({
      id: "st1",
      email: "inv@example.com",
      ruleId: "rule-1",
      inviteExpiresAt: new Date(Date.now() + 60_000),
      acceptedAt: null,
    });
    updateMock.mockResolvedValue({ count: 1 });

    const res = await POST(
      new NextRequest(
        `https://x.test/api/invites/rule-stakeholder/verify?token=${"x".repeat(12)}`,
        { method: "POST" },
      ),
    );

    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toContain("/invite/rule-1");
    expect(updateMock).toHaveBeenCalled();
    expect(upsertMock).not.toHaveBeenCalled();
    expect(createSessionMock).not.toHaveBeenCalled();
    expect(setCookieMock).not.toHaveBeenCalled();
  });
});

describe("a browser that already opened another invitation", () => {
  const url = `https://x.test/api/invites/rule-stakeholder/verify?token=${"x".repeat(12)}`;
  const invitedAs = (email: string, ruleIds: string[]) =>
    getInviteSessionMock.mockResolvedValue({
      user: { id: "u1", email },
      ruleIds,
    });

  function storeInvitation(acceptedAt: Date | null) {
    findUniqueMock.mockResolvedValue({
      id: "st2",
      email: "inv@example.com",
      ruleId: "rule-2",
      inviteExpiresAt: new Date(Date.now() + 60_000),
      acceptedAt,
    });
  }

  beforeEach(() => {
    getSessionMock.mockResolvedValue(null);
    updateMock.mockResolvedValue({ count: 1 });
    upsertMock.mockResolvedValue({ id: "u1", email: "inv@example.com" });
    createSessionMock.mockResolvedValue({
      token: "sess",
      expiresAt: new Date(),
    });
  });

  it.each([
    [
      "keeps the first Rule for the same address",
      "Inv@example.com",
      ["rule-1", "rule-2"],
    ],
    [
      "drops the first Rule for another address",
      "else@example.com",
      ["rule-2"],
    ],
  ])("%s", async (_name, email, inviteRuleIds) => {
    storeInvitation(null);
    invitedAs(email, ["rule-1"]);

    await POST(new NextRequest(url, { method: "POST" }));

    expect(createSessionMock).toHaveBeenCalledWith("u1", { inviteRuleIds });
  });

  it.each([
    [
      "opens the Rule again in the browser that used it",
      "inv@example.com",
      ["rule-2"],
      "/invite/rule-2",
    ],
    [
      "is expired in a browser that opened a different Rule",
      "inv@example.com",
      ["rule-1"],
      "/invite/expired",
    ],
    [
      "is expired in a browser opened for another address",
      "else@example.com",
      ["rule-2"],
      "/invite/expired",
    ],
  ])("a used link %s", async (_name, email, ruleIds, destination) => {
    storeInvitation(new Date());
    invitedAs(email, ruleIds);

    const res = await GET(new NextRequest(url));

    expect(res.headers.get("location")).toContain(destination);
    expect(createSessionMock).not.toHaveBeenCalled();
  });
});

describe("an invitation that has an account", () => {
  const token = "x".repeat(12);
  const url = `https://x.test/api/invites/rule-stakeholder/verify?token=${token}&copy=1`;
  const opened = "https://x.test/invite/rule-1?copy=1";
  const confirm = `https://x.test/invite/confirm?token=${token}&copy=1`;
  const loginFirst = `https://x.test/login?next=${encodeURIComponent("/invite/rule-1?copy=1")}`;
  const wrongAccount = "https://x.test/login?error=stakeholder_wrong_account";
  const expired = `https://x.test/invite/expired?token=${token}`;

  const account = { id: "u1", email: "new@example.com" };
  const other = { id: "u2", email: "inv@example.com" };

  function storeInvitation(
    accountEmail: string,
    dates: { acceptedAt?: Date | null; inviteExpiresAt?: Date | null } = {},
  ) {
    findUniqueMock.mockResolvedValue({
      id: "st1",
      email: "inv@example.com",
      userId: "u1",
      user: { email: accountEmail },
      ruleId: "rule-1",
      inviteExpiresAt: new Date(Date.now() + 60_000),
      acceptedAt: null,
      ...dates,
    });
  }

  beforeEach(() => {
    getSessionMock.mockResolvedValue(null);
    updateMock.mockResolvedValue({ count: 1 });
    createSessionMock.mockResolvedValue({
      token: "sess",
      expiresAt: new Date(),
    });
  });

  it("accepts for that account", async () => {
    storeInvitation("inv@example.com");

    const get = await GET(new NextRequest(url));
    const post = await POST(new NextRequest(url, { method: "POST" }));

    expect(get.headers.get("location")).toBe(confirm);
    expect(post.headers.get("location")).toBe(opened);
    expect(upsertMock).not.toHaveBeenCalled();
    expect(addressCountMock).toHaveBeenCalledWith({
      where: { id: "u1", email: "inv@example.com" },
    });
    expect(createSessionMock).toHaveBeenCalledWith("u1", {
      inviteRuleIds: ["rule-1"],
    });
  });

  const pending = {};
  const used = { acceptedAt: new Date(), inviteExpiresAt: null };
  const old = { inviteExpiresAt: new Date(0) };

  describe.each([
    ["pending", pending],
    ["used", used],
    ["expired", old],
  ])("whose address is another one by now, %s", (_state, dates) => {
    it.each([
      ["opens for the account's login", { login: account }, opened],
      ["is not another login's", { login: other }, wrongAccount],
      ["asks for a login", {}, loginFirst],
      [
        "opens where the account already opened the Rule",
        { invited: account, ruleIds: ["rule-1"] },
        opened,
      ],
      [
        "asks for a login where the account opened another Rule",
        { invited: account, ruleIds: ["rule-2"] },
        loginFirst,
      ],
      [
        "asks for a login where another account opened the Rule",
        { invited: other, ruleIds: ["rule-1"] },
        loginFirst,
      ],
    ] as [
      string,
      {
        login?: typeof account;
        invited?: typeof account;
        ruleIds?: string[];
      },
      string,
    ][])("%s", async (_name, browser, destination) => {
      storeInvitation("new@example.com", dates);
      getSessionMock.mockResolvedValue(
        browser.login ? { user: browser.login } : null,
      );
      getInviteSessionMock.mockResolvedValue(
        browser.invited
          ? { user: browser.invited, ruleIds: browser.ruleIds }
          : null,
      );

      const get = await GET(new NextRequest(url));
      const post = await POST(new NextRequest(url, { method: "POST" }));

      expect(get.status).toBe(307);
      expect(post.status).toBe(303);
      for (const res of [get, post]) {
        const location = res.headers.get("location") ?? "";
        expect(
          destination === wrongAccount
            ? location.startsWith(wrongAccount)
            : location === destination,
          location,
        ).toBe(true);
      }
      expect(upsertMock).not.toHaveBeenCalled();
      expect(updateMock).not.toHaveBeenCalled();
      expect(createSessionMock).not.toHaveBeenCalled();
    });
  });

  it("keeps the Rules its account opened before", async () => {
    storeInvitation("inv@example.com");
    getInviteSessionMock.mockResolvedValue({
      user: { id: "u1", email: "inv@example.com" },
      ruleIds: ["rule-2"],
    });

    await POST(new NextRequest(url, { method: "POST" }));

    expect(createSessionMock).toHaveBeenCalledWith("u1", {
      inviteRuleIds: ["rule-2", "rule-1"],
    });
  });

  it("is expired for its account's address when used", async () => {
    storeInvitation("inv@example.com", used);

    const res = await GET(new NextRequest(url));

    expect(res.headers.get("location")).toBe(expired);
  });

  it.each([
    [
      "the account's address changed",
      () => addressCountMock.mockResolvedValue(0),
    ],
    ["the account is gone", () => lockMock.mockReturnValue([])],
    [
      "the invitation has another account",
      () => updateMock.mockResolvedValue({ count: 0 }),
    ],
  ])(
    "looks at the link again when %s while it is stored",
    async (_name, change) => {
      storeInvitation("inv@example.com");
      change();

      const res = await POST(new NextRequest(url, { method: "POST" }));

      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toBe(
        `https://x.test/api/invites/rule-stakeholder/verify?token=${token}&copy=1`,
      );
      expect(createSessionMock).not.toHaveBeenCalled();
      expect(setCookieMock).not.toHaveBeenCalled();
    },
  );
});
