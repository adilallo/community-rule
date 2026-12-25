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
const sessionKindMock = { current: "login" as "login" | "invite" };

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
  sendEmailChangeNoticeToCurrentAddress: vi.fn().mockResolvedValue(undefined),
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
      kind: sessionKindMock.current,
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

function postJson(body: unknown) {
  return new NextRequest("https://x.test/api/user/email-change/request", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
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
  sessionKindMock.current = "login";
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

  it("returns 400 when new email equals current email", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValue({
      id: "u1",
      email: "same@x.com",
    });
    const res = await POST(postJson({ newEmail: "same@x.com" }), undefined);
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error?: { code?: string } };
    expect(body.error?.code).toBe("validation_error");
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
  });

  it("refuses email change from an invitation session", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    sessionKindMock.current = "invite";
    getSessionUserMock.mockResolvedValue({
      id: "u1",
      email: "old@x.com",
    });
    const res = await POST(postJson({ newEmail: "new@x.com" }), undefined);
    expect(res.status).toBe(403);
    expect(emailChangeUpsertMock).not.toHaveBeenCalled();
    expect(sendEmailChangeEmailMock).not.toHaveBeenCalled();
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
