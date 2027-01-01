import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const deleteManyMock = vi.fn();
const createMock = vi.fn();
const getSessionPepperMock = vi.fn();
const sendMagicLinkEmailMock = vi.fn();
const sendSaveProgressEmailMock = vi.fn();
const uploadIdsForLoginLinkMock = vi.fn();
const findUserMock = vi.fn();
const countSaveLinkMock = vi.fn();
const rateLimitKeyMock = vi.fn((..._args: unknown[]) => ({ ok: true }));

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
  getSessionPepper: () => getSessionPepperMock(),
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    $executeRaw: async () => 1,
    user: { findUnique: (...args: unknown[]) => findUserMock(...args) },
    $transaction: (writes: unknown[]) => Promise.all(writes),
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
  sendSaveProgressEmail: (...args: unknown[]) =>
    sendSaveProgressEmailMock(...args),
}));

vi.mock("../../lib/server/rateLimit", () => ({
  rateLimitCoolingDown: () => false,
  rateLimitHits: () => ({ ok: true }),
  rateLimitHitsCheck: () => ({ ok: true }),
  rateLimitKey: (...args: unknown[]) => rateLimitKeyMock(...args),
  rateLimitRelease: () => {},
}));

vi.mock("../../lib/server/weeklyCounts", () => ({
  countSaveLink: (...args: unknown[]) => countSaveLinkMock(...args),
}));

vi.mock("../../lib/server/guestRuleClaim", () => ({
  snapshotGuestClaimHashesFromCookie: vi.fn().mockResolvedValue([]),
}));

vi.mock("../../lib/server/uploads/linkUploads", () => ({
  uploadIdsForLoginLink: (...args: unknown[]) =>
    uploadIdsForLoginLinkMock(...args),
}));

import { logger } from "../../lib/logger";
import { POST } from "../../app/api/auth/magic-link/request/route";
import { snapshotGuestClaimHashesFromCookie } from "../../lib/server/guestRuleClaim";

const CREATED = { id: "row-new", createdAt: new Date("2026-01-01T00:00:00Z") };

function post(body: unknown, headers: Record<string, string> = {}) {
  return POST(
    new NextRequest("https://x.test/api/auth/magic-link/request", {
      method: "POST",
      body: JSON.stringify(body),
      headers: { "content-type": "application/json", ...headers },
    }),
    undefined,
  );
}

beforeEach(() => {
  isDatabaseConfiguredMock.mockReset();
  deleteManyMock.mockReset();
  createMock.mockReset();
  getSessionPepperMock.mockReset();
  sendMagicLinkEmailMock.mockReset();
  sendSaveProgressEmailMock.mockReset();
  uploadIdsForLoginLinkMock.mockReset();
  findUserMock.mockReset();
  countSaveLinkMock.mockReset();
  rateLimitKeyMock.mockClear();
  uploadIdsForLoginLinkMock.mockResolvedValue([]);
  isDatabaseConfiguredMock.mockReturnValue(true);
  getSessionPepperMock.mockReturnValue("pepper");
  deleteManyMock.mockResolvedValue(undefined);
  createMock.mockResolvedValue(CREATED);
  sendMagicLinkEmailMock.mockResolvedValue(undefined);
  sendSaveProgressEmailMock.mockResolvedValue(undefined);
  vi.mocked(snapshotGuestClaimHashesFromCookie).mockResolvedValue([]);
});

describe("POST /api/auth/magic-link/request", () => {
  it("returns 503 when the database is not configured", async () => {
    isDatabaseConfiguredMock.mockReturnValue(false);
    const res = await POST(
      new NextRequest("https://x.test/api/auth/magic-link/request", {
        method: "POST",
        body: JSON.stringify({ email: "a@b.co" }),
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
    expect(createMock).toHaveBeenCalled();
    expect(sendMagicLinkEmailMock).toHaveBeenCalledWith(
      "member@example.com",
      expect.stringContaining("/api/auth/magic-link/verify?token="),
      "https://x.test",
    );
    expect(sendSaveProgressEmailMock).not.toHaveBeenCalled();
  });

  it("removes only the older links, and only once the new one is sent", async () => {
    const res = await post({ email: "member@example.com" });
    expect(res.status).toBe(200);
    expect(deleteManyMock).toHaveBeenCalledTimes(1);
    expect(deleteManyMock).toHaveBeenCalledWith({
      where: {
        email: "member@example.com",
        createdAt: { lt: CREATED.createdAt },
      },
    });
    expect(deleteManyMock.mock.invocationCallOrder[0]).toBeGreaterThan(
      sendMagicLinkEmailMock.mock.invocationCallOrder[0]!,
    );
  });

  it("still reports the link as sent when the older ones cannot be removed", async () => {
    const errorSpy = vi.spyOn(logger, "error").mockImplementation(() => {});
    try {
      deleteManyMock.mockRejectedValueOnce(new Error("db down"));
      const res = await post({ email: "member@example.com" });
      expect(res.status).toBe(200);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("returns 415 for a body that is not labelled as JSON", async () => {
    const res = await post(
      { email: "a@b.co" },
      { "content-type": "text/plain" },
    );
    expect(res.status).toBe(415);
    expect(createMock).not.toHaveBeenCalled();
  });

  describe("Save your progress", () => {
    const saveRequest = {
      email: "Member@Example.com",
      next: "/create/review?syncDraft=1",
      draft: { title: "Oak Street", communitySaveEmail: "member@example.com" },
    };

    it("sends the saved-draft mail with the community name", async () => {
      const res = await post(saveRequest);
      expect(res.status).toBe(200);
      expect(sendSaveProgressEmailMock).toHaveBeenCalledWith({
        to: "member@example.com",
        verifyUrl: expect.stringContaining(
          "https://x.test/api/auth/magic-link/verify?token=",
        ),
        origin: "https://x.test",
        communityName: "Oak Street",
      });
      expect(sendMagicLinkEmailMock).not.toHaveBeenCalled();
    });

    it("sends the saved-draft mail from any step Save and exit is pressed on", async () => {
      const res = await post({
        ...saveRequest,
        next: "/create/core-values?syncDraft=1&draftSave=save-1",
      });
      expect(res.status).toBe(200);
      expect(sendSaveProgressEmailMock).toHaveBeenCalledTimes(1);
      expect(sendMagicLinkEmailMock).not.toHaveBeenCalled();
    });

    it("sends the saved-draft mail for a path that names the save, and keeps the name on the link", async () => {
      const next = `${saveRequest.next}&draftSave=save-1`;
      const res = await post({ ...saveRequest, next });
      expect(res.status).toBe(200);
      expect(sendSaveProgressEmailMock).toHaveBeenCalledTimes(1);
      expect(createMock).toHaveBeenCalledWith({
        data: expect.objectContaining({ nextPath: next }),
      });
    });

    it.each([
      ["a different address", { ...saveRequest, email: "other@example.com" }],
      ["a page that takes no draft back", { ...saveRequest, next: "/create/final-review" }],
      ["no draft", { email: saveRequest.email, next: saveRequest.next }],
    ])("sends the login mail for %s", async (_label, body) => {
      const res = await post(body);
      expect(res.status).toBe(200);
      expect(sendMagicLinkEmailMock).toHaveBeenCalledTimes(1);
      expect(sendSaveProgressEmailMock).not.toHaveBeenCalled();
    });

    it("keeps the earlier link when the mail cannot be sent", async () => {
      const errorSpy = vi.spyOn(logger, "error").mockImplementation(() => {});
      try {
        sendSaveProgressEmailMock.mockRejectedValueOnce(new Error("smtp down"));
        const res = await post(saveRequest);
        expect(res.status).toBe(502);
        expect(deleteManyMock).toHaveBeenCalledTimes(1);
        expect(deleteManyMock).toHaveBeenCalledWith({
          where: { id: CREATED.id },
        });
      } finally {
        errorSpy.mockRestore();
      }
    });
  });

  describe("a draft that belongs to an account", () => {
    const saveRequest = {
      email: "Member@Example.com",
      next: "/create/review?syncDraft=1",
      draft: {
        title: "Oak Street",
        communitySaveEmail: "member@example.com",
        startCounted: true,
      },
    };
    const postFor = (account?: string) =>
      post(saveRequest, account ? { "X-Shown-Account": account } : {});

    it("goes to the address the account has now", async () => {
      findUserMock.mockResolvedValue({ email: "member@example.com" });
      const res = await postFor("user-1");
      expect(res.status).toBe(200);
      expect(findUserMock).toHaveBeenCalledWith({
        where: { id: "user-1" },
        select: { email: true },
      });
      expect(createMock.mock.calls[0][0].data.draftPayload).toEqual(
        saveRequest.draft,
      );
      expect(uploadIdsForLoginLinkMock).toHaveBeenCalledWith(saveRequest.draft);
      expect(sendSaveProgressEmailMock).toHaveBeenCalledTimes(1);
      expect(countSaveLinkMock).toHaveBeenCalledTimes(1);
    });

    it.each([
      ["another address", { email: "other@example.com" }],
      ["an account that is gone", null],
    ])("stays out of the login mail for %s", async (_label, owner) => {
      findUserMock.mockResolvedValue(owner);
      const res = await postFor("user-1");
      expect(createMock.mock.calls[0][0].data).toMatchObject({
        email: "member@example.com",
        nextPath: saveRequest.next,
        draftUploadIds: [],
      });
      expect(createMock.mock.calls[0][0].data).not.toHaveProperty(
        "draftPayload",
      );
      expect(uploadIdsForLoginLinkMock).toHaveBeenCalledWith(undefined);
      expect(sendMagicLinkEmailMock).toHaveBeenCalledTimes(1);
      expect(sendSaveProgressEmailMock).not.toHaveBeenCalled();
      expect(countSaveLinkMock).not.toHaveBeenCalled();

      const limits = rateLimitKeyMock.mock.calls.slice();
      rateLimitKeyMock.mockClear();
      const guest = await postFor();
      expect([res.status, await res.json()]).toEqual([
        guest.status,
        await guest.json(),
      ]);
      expect(limits).toEqual(rateLimitKeyMock.mock.calls);
    });

    it("may be asked for again at once after a failed mail", async () => {
      const errorSpy = vi.spyOn(logger, "error").mockImplementation(() => {});
      findUserMock.mockResolvedValue(null);
      sendMagicLinkEmailMock.mockRejectedValueOnce(new Error("smtp down"));
      const res = await postFor("user-1");
      errorSpy.mockRestore();
      expect(res.status).toBe(502);
      expect(rateLimitKeyMock).toHaveBeenLastCalledWith(
        "magic-email-failed-save:member@example.com",
        0,
      );
    });
  });

  it("stores guest Rule hashes from this browser on the login request", async () => {
    const hash = "a".repeat(64);
    vi.mocked(snapshotGuestClaimHashesFromCookie).mockResolvedValueOnce([
      hash,
    ]);
    const res = await POST(
      new NextRequest("https://x.test/api/auth/magic-link/request", {
        method: "POST",
        body: JSON.stringify({ email: "a@b.co" }),
        headers: { "content-type": "application/json" },
      }),
      undefined,
    );
    expect(res.status).toBe(200);
    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: "a@b.co",
          guestClaimHashes: [hash],
        }),
      }),
    );
  });

  it("stores which of the draft's files this browser uploaded", async () => {
    uploadIdsForLoginLinkMock.mockResolvedValueOnce(["logo-1"]);
    const draft = { title: "Oak Street", communityAvatarUrl: "/logo.png" };
    const res = await post({ email: "a@b.co", draft });
    expect(res.status).toBe(200);
    expect(uploadIdsForLoginLinkMock).toHaveBeenCalledWith(draft);
    expect(createMock.mock.calls[0][0].data.draftUploadIds).toEqual(["logo-1"]);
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
          email: "a@b.co",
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

  it("returns 502 and removes only the new token when mail fails", async () => {
    sendMagicLinkEmailMock.mockRejectedValueOnce(new Error("smtp down"));
    const res = await POST(
      new NextRequest("https://x.test/api/auth/magic-link/request", {
        method: "POST",
        body: JSON.stringify({ email: "a@b.co" }),
        headers: { "content-type": "application/json" },
      }),
      undefined,
    );
    expect(res.status).toBe(502);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe("mail_failed");
    expect(deleteManyMock).toHaveBeenCalledTimes(1);
    expect(deleteManyMock).toHaveBeenCalledWith({ where: { id: CREATED.id } });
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
