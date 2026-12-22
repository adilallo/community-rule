import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const userDeleteMock = vi.fn();
const getSessionUserMock = vi.fn();
const sessionKindMock = { current: "login" as "login" | "invite" };

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    user: {
      delete: (...args: unknown[]) => userDeleteMock(...args),
    },
  },
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
  getSession: async () => {
    const user = await getSessionUserMock();
    if (!user) return null;
    return {
      user,
      kind: sessionKindMock.current,
      tokenHash: "session-hash",
      pendingGuestClaimHashes: [],
    };
  },
  clearSessionCookie: vi.fn(),
}));

vi.mock("../../lib/server/uploads/deleteUploadedFiles", () => ({
  deleteUploadsForUser: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("../../lib/server/guestRuleClaim", () => ({
  clearGuestRuleClaimCookie: vi.fn().mockResolvedValue(undefined),
}));

import { DELETE } from "../../app/api/user/me/route";

beforeEach(() => {
  isDatabaseConfiguredMock.mockReset();
  userDeleteMock.mockReset();
  getSessionUserMock.mockReset();
  sessionKindMock.current = "login";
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
    expect(userDeleteMock).not.toHaveBeenCalled();
  });

  it("refuses account deletion from an invitation session", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    sessionKindMock.current = "invite";
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    const res = await DELETE(
      new NextRequest("https://x.test/api/user/me"),
      undefined,
    );
    expect(res.status).toBe(403);
    expect(userDeleteMock).not.toHaveBeenCalled();
  });

  it("deletes the user and returns 200 when signed in", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    userDeleteMock.mockResolvedValueOnce(undefined);
    const res = await DELETE(
      new NextRequest("https://x.test/api/user/me"),
      undefined,
    );
    expect(res.status).toBe(200);
    expect(userDeleteMock).toHaveBeenCalledWith({ where: { id: "u1" } });
  });
});
