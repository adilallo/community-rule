import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfigured = vi.hoisted(() => vi.fn());
const getSessionUser = vi.hoisted(() => vi.fn());
const destroySessionFromRequest = vi.hoisted(() => vi.fn());
const clearSessionCookie = vi.hoisted(() => vi.fn());
const clearGuestRuleClaimCookie = vi.hoisted(() => vi.fn());
const deleteRuleDraftForUser = vi.hoisted(() => vi.fn());
const accountDelete = vi.hoisted(() => vi.fn());
const ruleFind = vi.hoisted(() => vi.fn());
const ruleDelete = vi.hoisted(() => vi.fn());

vi.mock("../../lib/server/env", () => ({ isDatabaseConfigured }));
vi.mock("../../lib/server/db", () => ({
  prisma: {
    publishedRule: { findUnique: ruleFind },
  },
}));
vi.mock("../../lib/server/session", () => ({
  getSessionUser,
  getSession: async () => {
    const user = await getSessionUser();
    return user ? { user, kind: "login", tokenHash: "h" } : null;
  },
  destroySessionFromRequest,
  clearSessionCookie,
}));
vi.mock("../../lib/server/guestRuleClaim", () => ({
  clearGuestRuleClaimCookie,
  browserHoldsClaimForHash: vi.fn().mockResolvedValue(false),
}));
vi.mock("../../lib/server/ruleDrafts", () => ({ deleteRuleDraftForUser }));
vi.mock("../../lib/server/uploads/linkUploads", () => ({
  linkUploadsToDraft: vi.fn(),
}));
vi.mock("../../lib/server/ruleDeletion", () => ({
  deleteFinishedRule: ruleDelete,
}));
vi.mock("../../lib/server/accountDeletion", () => ({
  deleteAccount: accountDelete,
}));

import { POST as logout } from "../../app/api/auth/logout/route";
import { DELETE as deleteDraft } from "../../app/api/drafts/me/route";
import { DELETE as deleteRule } from "../../app/api/rules/[id]/route";
import { DELETE as deleteAccount } from "../../app/api/user/me/route";

const request = (path: string, method = "DELETE") =>
  new NextRequest(`https://x.test${path}`, { method });

const calls = {
  draft: () => deleteDraft(request("/api/drafts/me"), undefined),
  rule: () =>
    deleteRule(request("/api/rules/r1"), {
      params: Promise.resolve({ id: "r1" }),
    }),
  account: () =>
    deleteAccount(
      new NextRequest("https://x.test/api/user/me", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ userId: "u1" }),
      }),
      undefined,
    ),
  logout: () => logout(request("/api/auth/logout", "POST"), undefined),
};

describe("delete and log out when the server fails", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isDatabaseConfigured.mockReturnValue(true);
    getSessionUser.mockResolvedValue({ id: "u1", email: "dani@example.com" });
    ruleFind.mockResolvedValue({ id: "r1", userId: "u1" });
  });

  it.each(["draft", "rule", "account", "logout"] as const)(
    "answers 503 without touching anything when there is no database (%s)",
    async (name) => {
      isDatabaseConfigured.mockReturnValue(false);
      const res = await calls[name]();

      expect(res.status).toBe(503);
      expect((await res.json()).error.code).toBe("db_unavailable");
      for (const write of [
        deleteRuleDraftForUser,
        ruleDelete,
        accountDelete,
        destroySessionFromRequest,
      ]) {
        expect(write).not.toHaveBeenCalled();
      }
    },
  );

  it.each([
    ["draft", deleteRuleDraftForUser],
    ["rule", ruleDelete],
    ["account", accountDelete],
    ["logout", destroySessionFromRequest],
  ] as const)(
    "answers 500 without the database's own words when the write fails (%s)",
    async (name, write) => {
      write.mockRejectedValueOnce(new Error("connect ECONNREFUSED 10.0.0.4"));
      const res = await calls[name]();

      expect(res.status).toBe(500);
      expect(await res.text()).not.toContain("ECONNREFUSED");
    },
  );

  it("keeps the person logged in when their account could not be deleted", async () => {
    accountDelete.mockRejectedValueOnce(new Error("down"));
    await calls.account();

    expect(clearSessionCookie).not.toHaveBeenCalled();
    expect(clearGuestRuleClaimCookie).not.toHaveBeenCalled();
  });

  it("still forgets the guest Rule when the session row could not be removed", async () => {
    destroySessionFromRequest.mockRejectedValueOnce(new Error("down"));
    await calls.logout();

    expect(clearGuestRuleClaimCookie).toHaveBeenCalledTimes(1);
  });
});
