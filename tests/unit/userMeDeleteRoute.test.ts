import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const deleteAccountMock = vi.fn();
const getSessionUserMock = vi.fn();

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
  clearSessionCookie: vi.fn(),
}));

vi.mock("../../lib/server/guestRuleClaim", () => ({
  clearGuestRuleClaimCookie: vi.fn().mockResolvedValue(undefined),
}));

import { DELETE } from "../../app/api/user/me/route";

beforeEach(() => {
  isDatabaseConfiguredMock.mockReset();
  deleteAccountMock.mockReset();
  getSessionUserMock.mockReset();
});

describe("DELETE /api/user/me", () => {
  it("returns 503 when the database is not configured", async () => {
    isDatabaseConfiguredMock.mockReturnValue(false);
    const res = await DELETE(
      new NextRequest("https://x.test/api/user/me"),
      undefined,
    );
    expect(res.status).toBe(503);
  });

  it("returns 401 when not signed in", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue(null);
    const res = await DELETE(
      new NextRequest("https://x.test/api/user/me"),
      undefined,
    );
    expect(res.status).toBe(401);
    expect(deleteAccountMock).not.toHaveBeenCalled();
  });

  it("deletes the user and returns 200 when signed in", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    deleteAccountMock.mockResolvedValueOnce(undefined);
    const res = await DELETE(
      new NextRequest("https://x.test/api/user/me"),
      undefined,
    );
    expect(res.status).toBe(200);
    expect(deleteAccountMock).toHaveBeenCalledWith({
      userId: "u1",
      origin: "https://x.test",
    });
  });
});
