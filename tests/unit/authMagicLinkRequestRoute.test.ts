import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const deleteManyMock = vi.fn();
const createMock = vi.fn();
const getSessionPepperMock = vi.fn();
const sendMagicLinkEmailMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
  getSessionPepper: () => getSessionPepperMock(),
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    magicLinkToken: {
      deleteMany: (...args: unknown[]) => deleteManyMock(...args),
      create: (...args: unknown[]) => createMock(...args),
    },
  },
}));

vi.mock("../../lib/server/hash", () => ({
  hashSessionToken: (token: string) => `hash-${token}`,
  newSessionToken: () => "plain-token",
}));

vi.mock("../../lib/server/mail", () => ({
  sendMagicLinkEmail: (...args: unknown[]) => sendMagicLinkEmailMock(...args),
}));

vi.mock("../../lib/server/rateLimit", () => ({
  rateLimitKey: () => ({ ok: true }),
}));

vi.mock("../../lib/server/guestRuleClaim", () => ({
  snapshotGuestClaimHashesFromCookie: vi.fn().mockResolvedValue([]),
}));

import { logger } from "../../lib/logger";
import { POST } from "../../app/api/auth/magic-link/request/route";
import { snapshotGuestClaimHashesFromCookie } from "../../lib/server/guestRuleClaim";

beforeEach(() => {
  isDatabaseConfiguredMock.mockReset();
  deleteManyMock.mockReset();
  createMock.mockReset();
  getSessionPepperMock.mockReset();
  sendMagicLinkEmailMock.mockReset();
  isDatabaseConfiguredMock.mockReturnValue(true);
  getSessionPepperMock.mockReturnValue("pepper");
  deleteManyMock.mockResolvedValue(undefined);
  createMock.mockResolvedValue(undefined);
  sendMagicLinkEmailMock.mockResolvedValue(undefined);
  vi.mocked(snapshotGuestClaimHashesFromCookie).mockResolvedValue([]);
});

describe("POST /api/auth/magic-link/request", () => {
  it("returns 503 when the database is not configured", async () => {
    isDatabaseConfiguredMock.mockReturnValue(false);
    const res = await POST(
      new NextRequest("https://x.test/api/auth/magic-link/request", {
        method: "POST",
        body: JSON.stringify({ email: "a@b.c" }),
        headers: { "content-type": "application/json" },
      }),
      undefined,
    );
    expect(res.status).toBe(503);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("returns 400 for invalid JSON", async () => {
    const res = await POST(
      new NextRequest("https://x.test/api/auth/magic-link/request", {
        method: "POST",
        body: "not-json",
        headers: { "content-type": "application/json" },
      }),
      undefined,
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("invalid_json");
  });

  it("returns 400 for an invalid email", async () => {
    const res = await POST(
      new NextRequest("https://x.test/api/auth/magic-link/request", {
        method: "POST",
        body: JSON.stringify({ email: "not-an-email" }),
        headers: { "content-type": "application/json" },
      }),
      undefined,
    );
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("validation_error");
  });

  it("creates a token and sends mail for a valid email", async () => {
    const res = await POST(
      new NextRequest("https://x.test/api/auth/magic-link/request", {
        method: "POST",
        body: JSON.stringify({ email: "Member@Example.com" }),
        headers: { "content-type": "application/json" },
      }),
      undefined,
    );
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(deleteManyMock).toHaveBeenCalledWith({
      where: { email: "member@example.com" },
    });
    expect(createMock).toHaveBeenCalled();
    expect(sendMagicLinkEmailMock).toHaveBeenCalledWith(
      "member@example.com",
      expect.stringContaining("/api/auth/magic-link/verify?token="),
      "https://x.test",
    );
  });

  it("stores guest Rule hashes from this browser on the login request", async () => {
    const hash = "a".repeat(64);
    vi.mocked(snapshotGuestClaimHashesFromCookie).mockResolvedValueOnce([
      hash,
    ]);
    const res = await POST(
      new NextRequest("https://x.test/api/auth/magic-link/request", {
        method: "POST",
        body: JSON.stringify({ email: "a@b.c" }),
        headers: { "content-type": "application/json" },
      }),
      undefined,
    );
    expect(res.status).toBe(200);
    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: "a@b.c",
          guestClaimHashes: [hash],
        }),
      }),
    );
  });

  it("accepts an email longer than 48 characters", async () => {
    const email =
      "very.long.local-part.for.testing@subdomain.example.communityrule.org";
    expect(email.length).toBeGreaterThan(48);
    const res = await POST(
      new NextRequest("https://x.test/api/auth/magic-link/request", {
        method: "POST",
        body: JSON.stringify({ email }),
        headers: { "content-type": "application/json" },
      }),
      undefined,
    );
    expect(res.status).toBe(200);
    expect(sendMagicLinkEmailMock).toHaveBeenCalledWith(
      email,
      expect.stringContaining("/api/auth/magic-link/verify?token="),
      "https://x.test",
    );
  });

  it("rejects an email longer than 254 characters", async () => {
    const email = `${"a".repeat(243)}@example.com`;
    expect(email.length).toBeGreaterThan(254);
    const res = await POST(
      new NextRequest("https://x.test/api/auth/magic-link/request", {
        method: "POST",
        body: JSON.stringify({ email }),
        headers: { "content-type": "application/json" },
      }),
      undefined,
    );
    expect(res.status).toBe(400);
    expect(createMock).not.toHaveBeenCalled();
  });

  it("accepts a draft whose method-card support text is longer than 48 characters", async () => {
    const res = await POST(
      new NextRequest("https://x.test/api/auth/magic-link/request", {
        method: "POST",
        body: JSON.stringify({
          email: "a@b.c",
          draft: {
            customMethodCardMetaById: {
              "00000000-0000-4000-8000-000000000001": {
                label: "Signal",
                supportText:
                  "A decision is assumed approved unless objections are raised within a specified timeframe.",
              },
            },
          },
        }),
        headers: { "content-type": "application/json" },
      }),
      undefined,
    );
    expect(res.status).toBe(200);
  });

  it("returns 502 and rolls back the token when mail fails", async () => {
    sendMagicLinkEmailMock.mockRejectedValueOnce(new Error("smtp down"));
    const res = await POST(
      new NextRequest("https://x.test/api/auth/magic-link/request", {
        method: "POST",
        body: JSON.stringify({ email: "a@b.c" }),
        headers: { "content-type": "application/json" },
      }),
      undefined,
    );
    expect(res.status).toBe(502);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("mail_failed");
    expect(deleteManyMock).toHaveBeenCalledTimes(2);
  });

  it("logs a request id rather than the email when mail fails", async () => {
    const errorSpy = vi.spyOn(logger, "error").mockImplementation(() => {});
    try {
      sendMagicLinkEmailMock.mockRejectedValueOnce(new Error("smtp down"));
      const res = await POST(
        new NextRequest("https://x.test/api/auth/magic-link/request", {
          method: "POST",
          body: JSON.stringify({ email: "member@example.com" }),
          headers: {
            "content-type": "application/json",
            "x-request-id": "req-no-email",
          },
        }),
        undefined,
      );
      expect(res.status).toBe(502);
      expect(errorSpy).toHaveBeenCalled();
      const payload = errorSpy.mock.calls[0]?.[0] as Record<string, unknown>;
      expect(payload.requestId).toBe("req-no-email");
      expect(JSON.stringify(payload)).not.toContain("member@example.com");
    } finally {
      errorSpy.mockRestore();
    }
  });
});
