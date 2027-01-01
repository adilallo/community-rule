import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const deleteAccountMock = vi.fn();
const getSessionUserMock = vi.fn();
const clearSessionCookieMock = vi.fn();
const clearGuestRuleClaimCookieMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
}));

vi.mock("../../lib/server/db", () => ({ prisma: {} }));

vi.mock("../../lib/server/accountDeletion", () => ({
  deleteAccount: (_db: unknown, args: unknown) => deleteAccountMock(args),
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
  getSession: async () => {
    const user = await getSessionUserMock();
    if (!user) return null;
    return {
      user,
      tokenHash: "session-hash",
      pendingGuestClaimHashes: [],
    };
  },
  clearSessionCookie: () => clearSessionCookieMock(),
}));

vi.mock("../../lib/server/guestRuleClaim", () => ({
  clearGuestRuleClaimCookie: () => clearGuestRuleClaimCookieMock(),
}));

import { DELETE } from "../../app/api/user/me/route";

beforeEach(() => {
  isDatabaseConfiguredMock.mockReset();
  deleteAccountMock.mockReset();
  getSessionUserMock.mockReset();
  clearSessionCookieMock.mockReset();
  clearGuestRuleClaimCookieMock.mockReset();
});

const press = (shownAccount: string | null = "u1") =>
  DELETE(
    new NextRequest("https://x.test/api/user/me", {
      method: "DELETE",
      headers: shownAccount === null ? {} : { "X-Shown-Account": shownAccount },
    }),
    undefined,
  );

describe("DELETE /api/user/me", () => {
  it("returns 503 when the database is not configured", async () => {
    isDatabaseConfiguredMock.mockReturnValue(false);
    const res = await press();
    expect(res.status).toBe(503);
  });

  it("returns 401 when not signed in", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue(null);
    const res = await press();
    expect(res.status).toBe(401);
    expect(deleteAccountMock).not.toHaveBeenCalled();
  });

  it("deletes the user and returns 200 when signed in", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    deleteAccountMock.mockResolvedValueOnce(undefined);
    const res = await press();
    expect(res.status).toBe(200);
    expect(deleteAccountMock).toHaveBeenCalledWith({
      userId: "u1",
      origin: "https://x.test",
    });
    expect(clearSessionCookieMock).toHaveBeenCalledTimes(1);
    expect(clearGuestRuleClaimCookieMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["names another account", "u2"],
    ["names no account", null],
    ["leaves the name empty", ""],
  ])(
    "deletes nothing and keeps the login when the request %s",
    async (_what, shownAccount) => {
      isDatabaseConfiguredMock.mockReturnValue(true);
      getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
      const res = await press(shownAccount);
      expect(res.status).toBe(409);
      expect((await res.json()).error.code).toBe("other_account");
      expect(deleteAccountMock).not.toHaveBeenCalled();
      expect(clearSessionCookieMock).not.toHaveBeenCalled();
      expect(clearGuestRuleClaimCookieMock).not.toHaveBeenCalled();
    },
  );
});
