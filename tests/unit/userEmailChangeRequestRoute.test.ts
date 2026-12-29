import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const getSessionUserMock = vi.fn();
const userFindUniqueMock = vi.fn();
const emailChangeDeleteManyMock = vi.fn();
const emailChangeUpsertMock = vi.fn();
const emailChangeFindUniqueMock = vi.fn();
const emailChangeUpdateManyMock = vi.fn();
const rateLimitKeyMock = vi.fn();
const sendEmailChangeEmailMock = vi.fn();
const sendNoticeMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
  getSessionPepper: () => "test-pepper",
}));

vi.mock("../../lib/server/rateLimit", () => ({
  rateLimitCoolingDown: () => false,
  rateLimitKey: (...args: unknown[]) => rateLimitKeyMock(...args),
}));

vi.mock("../../lib/server/mail", () => ({
  sendEmailChangeEmail: (...args: unknown[]) =>
    sendEmailChangeEmailMock(...args),
  sendEmailChangeNoticeToCurrentAddress: (...args: unknown[]) =>
    sendNoticeMock(...args),
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    user: {
      findUnique: (...args: unknown[]) => userFindUniqueMock(...args),
    },
    emailChangeToken: {
      deleteMany: (...args: unknown[]) => emailChangeDeleteManyMock(...args),
      upsert: (...args: unknown[]) => emailChangeUpsertMock(...args),
      findUnique: (...args: unknown[]) => emailChangeFindUniqueMock(...args),
      updateMany: (...args: unknown[]) => emailChangeUpdateManyMock(...args),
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
      tokenHash: "session-hash",
      pendingGuestClaimHashes: [],
    };
  },
}));

vi.mock("../../lib/server/hash", () => ({
  hashSessionToken: () => "hashed-token",
  newSessionToken: () => "raw-token-1234567890",
}));

import { POST } from "../../app/api/user/email-change/request/route";

function postJson(body: unknown, shownAccount: string | null = "u1") {
  return new NextRequest("https://x.test/api/user/email-change/request", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(shownAccount === null ? {} : { "X-Shown-Account": shownAccount }),
    },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  isDatabaseConfiguredMock.mockReset();
  getSessionUserMock.mockReset();
  userFindUniqueMock.mockReset();
  emailChangeDeleteManyMock.mockReset();
  emailChangeUpsertMock.mockReset();
  emailChangeFindUniqueMock.mockReset();
  emailChangeUpdateManyMock.mockReset();
  emailChangeFindUniqueMock.mockResolvedValue(null);
  rateLimitKeyMock.mockReset();
  sendEmailChangeEmailMock.mockReset();
  sendNoticeMock.mockReset().mockResolvedValue(undefined);
  rateLimitKeyMock.mockReturnValue({ ok: true as const });
});

describe("POST /api/user/email-change/request", () => {
  it("returns 503 when the database is not configured", async () => {
    isDatabaseConfiguredMock.mockReturnValue(false);
    const res = await POST(postJson({ newEmail: "n@x.com" }), undefined);
    expect(res.status).toBe(503);
    expect(getSessionUserMock).not.toHaveBeenCalled();
  });

  it("returns 401 when not signed in", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue(null);
    const res = await POST(postJson({ newEmail: "n@x.com" }), undefined);
    expect(res.status).toBe(401);
    expect(userFindUniqueMock).not.toHaveBeenCalled();
  });

  it.each([
    ["names another account", "u2"],
    ["names no account", null],
    ["leaves the name empty", ""],
  ])(
    "writes and sends nothing when the request %s",
    async (_what, shownAccount) => {
      isDatabaseConfiguredMock.mockReturnValue(true);
      getSessionUserMock.mockResolvedValue({ id: "u1", email: "old@x.com" });

      const res = await POST(
        postJson({ newEmail: "new@x.com" }, shownAccount),
        undefined,
      );

      expect(res.status).toBe(409);
      expect(await res.json()).toMatchObject({
        error: { code: "other_account" },
      });
      for (const mock of [
        userFindUniqueMock,
        rateLimitKeyMock,
        emailChangeUpsertMock,
        emailChangeUpdateManyMock,
        emailChangeDeleteManyMock,
        sendEmailChangeEmailMock,
        sendNoticeMock,
      ]) {
        expect(mock).not.toHaveBeenCalled();
      }
    },
  );

  it("asks for a login first, whichever account is named", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue(null);
    for (const shownAccount of ["u1", null]) {
      const res = await POST(
        postJson({ newEmail: "n@x.com" }, shownAccount),
        undefined,
      );
      expect(res.status).toBe(401);
    }
  });

  it("returns 400 when new email equals current email", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({
      id: "u1",
      email: "same@x.com",
    });
    const res = await POST(postJson({ newEmail: "same@x.com" }), undefined);
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({
      error: { code: "validation_error" },
      details: { field: "newEmail" },
    });
    expect(emailChangeUpsertMock).not.toHaveBeenCalled();
  });

  it("returns 400 when the email is taken by another user", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({
      id: "u1",
      email: "old@x.com",
    });
    userFindUniqueMock.mockResolvedValueOnce({
      id: "u2",
      email: "taken@x.com",
    });
    const res = await POST(postJson({ newEmail: "taken@x.com" }), undefined);
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ details: { field: "newEmail" } });
    expect(emailChangeUpsertMock).not.toHaveBeenCalled();
  });

  it("returns 429 when rate limited", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({
      id: "u1",
      email: "old@x.com",
    });
    userFindUniqueMock.mockResolvedValueOnce(null);
    rateLimitKeyMock.mockReturnValueOnce({
      ok: false as const,
      retryAfterMs: 5000,
    });
    const res = await POST(postJson({ newEmail: "new@x.com" }), undefined);
    expect(res.status).toBe(429);
    expect(emailChangeUpsertMock).not.toHaveBeenCalled();
  });

  it("creates a token and sends mail on success", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({
      id: "u1",
      email: "old@x.com",
    });
    userFindUniqueMock.mockResolvedValueOnce(null);
    emailChangeUpsertMock.mockResolvedValueOnce({ id: "t1" });
    sendEmailChangeEmailMock.mockResolvedValueOnce(undefined);

    const res = await POST(postJson({ newEmail: "new@x.com" }), undefined);
    expect(res.status).toBe(200);
    const link = {
      newEmail: "new@x.com",
      tokenHash: "hashed-token",
      expiresAt: expect.any(Date),
    };
    expect(emailChangeUpsertMock).toHaveBeenCalledWith({
      where: { userId: "u1" },
      create: { userId: "u1", ...link },
      update: link,
    });
    expect(emailChangeDeleteManyMock).not.toHaveBeenCalled();
    expect(sendEmailChangeEmailMock).toHaveBeenCalledWith(
      "new@x.com",
      expect.stringContaining("/api/user/email-change/verify?token="),
      "https://x.test",
    );
    expect(sendNoticeMock).toHaveBeenCalledWith("old@x.com");
  });

  it("rolls back the token when mail send fails", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({
      id: "u1",
      email: "old@x.com",
    });
    userFindUniqueMock.mockResolvedValueOnce(null);
    emailChangeDeleteManyMock.mockResolvedValue({ count: 0 });
    emailChangeUpsertMock.mockResolvedValue({ id: "t1" });
    sendEmailChangeEmailMock.mockRejectedValueOnce(new Error("smtp down"));

    const res = await POST(postJson({ newEmail: "new@x.com" }), undefined);
    expect(res.status).toBe(502);
    expect(emailChangeDeleteManyMock).toHaveBeenCalledWith({
      where: { tokenHash: "hashed-token" },
    });
  });

  it("keeps an earlier link working when mail send fails", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({ id: "u1", email: "old@x.com" });
    userFindUniqueMock.mockResolvedValueOnce(null);
    const earlier = {
      newEmail: "first@x.com",
      tokenHash: "earlier-hash",
      expiresAt: new Date(Date.now() + 60_000),
    };
    emailChangeFindUniqueMock.mockResolvedValue(earlier);
    sendEmailChangeEmailMock.mockRejectedValueOnce(new Error("smtp down"));

    const res = await POST(postJson({ newEmail: "new@x.com" }), undefined);
    expect(res.status).toBe(502);
    expect(emailChangeUpdateManyMock).toHaveBeenCalledWith({
      where: { tokenHash: "hashed-token" },
      data: earlier,
    });
    expect(emailChangeDeleteManyMock).not.toHaveBeenCalled();
  });
});
