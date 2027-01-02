import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const getSessionPepperMock = vi.fn();
const hashSessionTokenMock = vi.fn();
const findUniqueMock = vi.fn();
const deleteMock = vi.fn();
const upsertMock = vi.fn();
const createSessionForUserMock = vi.fn();
const setSessionCookieMock = vi.fn();
const draftFindUniqueMock = vi.fn();
const draftUpsertMock = vi.fn();
const claimUploadsForDraftMock = vi.fn();
const browserHashesMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
  getSessionPepper: () => getSessionPepperMock(),
}));

vi.mock("../../lib/server/hash", () => ({
  hashSessionToken: (...args: unknown[]) => hashSessionTokenMock(...args),
}));

vi.mock("../../lib/server/session", () => ({
  createSessionForUser: (...args: unknown[]) =>
    createSessionForUserMock(...args),
  setSessionCookie: (...args: unknown[]) => setSessionCookieMock(...args),
}));

vi.mock("../../lib/server/guestRuleClaim", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  snapshotGuestClaimHashesFromCookie: () => browserHashesMock(),
}));

vi.mock("../../lib/server/uploads/linkUploads", () => ({
  claimUploadsForDraft: (_db: unknown, ...args: unknown[]) =>
    claimUploadsForDraftMock(...args),
}));

vi.mock("../../lib/server/db", () => {
  const client = {
    magicLinkToken: {
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
      deleteMany: (...args: unknown[]) => deleteMock(...args),
    },
    user: {
      upsert: (...args: unknown[]) => upsertMock(...args),
    },
    ruleDraft: {
      findUnique: (...args: unknown[]) => draftFindUniqueMock(...args),
      upsert: (...args: unknown[]) => draftUpsertMock(...args),
    },
    $executeRaw: async () => 1,
    $queryRaw: async () => [],
  };
  return {
    prisma: {
      ...client,
      $transaction: (run: (_tx: typeof client) => unknown) => run(client),
    },
  };
});

import { GET, POST } from "../../app/api/auth/magic-link/verify/route";

beforeEach(() => {
  isDatabaseConfiguredMock.mockReset();
  getSessionPepperMock.mockReset();
  hashSessionTokenMock.mockReset();
  findUniqueMock.mockReset();
  deleteMock.mockReset();
  upsertMock.mockReset();
  createSessionForUserMock.mockReset();
  setSessionCookieMock.mockReset();
  draftFindUniqueMock.mockReset();
  draftUpsertMock.mockReset();
  claimUploadsForDraftMock.mockReset();
  browserHashesMock.mockReset();

  browserHashesMock.mockResolvedValue([]);
  deleteMock.mockResolvedValue({ count: 1 });
  draftFindUniqueMock.mockResolvedValue(null);
  isDatabaseConfiguredMock.mockReturnValue(true);
  getSessionPepperMock.mockReturnValue("pepper");
  hashSessionTokenMock.mockReturnValue("token-hash");
});

function getWithToken(token: string) {
  return new NextRequest(
    `https://x.test/api/auth/magic-link/verify?token=${encodeURIComponent(token)}`,
  );
}

describe("GET /api/auth/magic-link/verify", () => {
  it("redirects with invalid_link when the token is missing", async () => {
    const res = await GET(
      new NextRequest("https://x.test/api/auth/magic-link/verify"),
    );
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("error=invalid_link");
  });

  it("redirects with invalid_link when no row matches", async () => {
    findUniqueMock.mockResolvedValue(null);
    const res = await GET(getWithToken("a-token-value-long-enough"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("error=invalid_link");
  });

  it("redirects with expired_link when the row is past expiresAt", async () => {
    findUniqueMock.mockResolvedValue({
      id: "row-1",
      email: "a@b.c",
      expiresAt: new Date(Date.now() - 1000),
      nextPath: null,
      draftPayload: null,
    });
    const res = await GET(getWithToken("a-token-value-long-enough"));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("error=expired_link");
    expect(deleteMock).not.toHaveBeenCalled();
  });

  it("redirects a valid token to the confirm page without spending it", async () => {
    const token = "a-token-value-long-enough";
    findUniqueMock.mockResolvedValue({
      id: "row-1",
      email: "a@b.c",
      expiresAt: new Date(Date.now() + 60_000),
      nextPath: "/create/review",
      draftPayload: null,
    });
    const res = await GET(getWithToken(token));
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toContain("/login/confirm");
    expect(res.headers.get("location")).toContain(encodeURIComponent(token));
    expect(deleteMock).not.toHaveBeenCalled();
    expect(upsertMock).not.toHaveBeenCalled();
    expect(createSessionForUserMock).not.toHaveBeenCalled();
    expect(setSessionCookieMock).not.toHaveBeenCalled();
  });

  it("leaves the token unspent after two scanner GETs so POST can still spend it", async () => {
    const token = "a-token-value-long-enough";
    findUniqueMock.mockResolvedValue({
      id: "row-1",
      email: "a@b.c",
      expiresAt: new Date(Date.now() + 60_000),
      nextPath: "/create/review",
      draftPayload: null,
    });
    const scannerGet = () =>
      GET(
        new NextRequest(
          `https://x.test/api/auth/magic-link/verify?token=${token}`,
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
    expect(first.headers.get("location")).toContain("/login/confirm");
    expect(second.headers.get("location")).toContain("/login/confirm");
    expect(deleteMock).not.toHaveBeenCalled();
    expect(createSessionForUserMock).not.toHaveBeenCalled();

    upsertMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    createSessionForUserMock.mockResolvedValue({
      token: "sess",
      expiresAt: new Date(),
    });
    const post = await POST(
      new NextRequest(
        `https://x.test/api/auth/magic-link/verify?token=${token}`,
        { method: "POST" },
      ),
    );
    expect(post.status).toBe(303);
    expect(deleteMock).toHaveBeenCalledWith({ where: { id: "row-1" } });
  });
});

describe("POST /api/auth/magic-link/verify", () => {
  it("spends a valid token, starts a session, and redirects", async () => {
    findUniqueMock.mockResolvedValue({
      id: "row-1",
      email: "a@b.c",
      expiresAt: new Date(Date.now() + 60_000),
      nextPath: "/create/review",
      draftPayload: null,
    });
    upsertMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    createSessionForUserMock.mockResolvedValue({
      token: "sess",
      expiresAt: new Date(),
    });

    const res = await POST(
      new NextRequest(getWithToken("a-token-value-long-enough").url, {
        method: "POST",
      }),
    );

    expect(res.status).toBe(303);
    expect(res.headers.get("location")).toContain("/create/review");
    expect(deleteMock).toHaveBeenCalledWith({ where: { id: "row-1" } });
    expect(upsertMock).toHaveBeenCalled();
    expect(setSessionCookieMock).toHaveBeenCalled();
    expect(createSessionForUserMock).toHaveBeenCalledWith("u1", {
      pendingGuestClaimHashes: [],
    });
  });

  it("carries the guest Rules of the login request and of this browser onto the session", async () => {
    const hash = "b".repeat(64);
    const ofThisBrowser = "c".repeat(64);
    browserHashesMock.mockResolvedValue([ofThisBrowser]);
    findUniqueMock.mockResolvedValue({
      id: "row-1",
      email: "a@b.c",
      expiresAt: new Date(Date.now() + 60_000),
      nextPath: "/",
      draftPayload: null,
      guestClaimHashes: [hash],
    });
    upsertMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    createSessionForUserMock.mockResolvedValue({
      token: "sess",
      expiresAt: new Date(),
    });

    const res = await POST(
      new NextRequest(getWithToken("a-token-value-long-enough").url, {
        method: "POST",
      }),
    );

    expect(res.status).toBe(303);
    expect(createSessionForUserMock).toHaveBeenCalledWith("u1", {
      pendingGuestClaimHashes: [hash, ofThisBrowser],
    });
  });
});

describe("POST /api/auth/magic-link/verify with a guest draft", () => {
  const draftPayload = { title: "Oak Street", currentStep: "review" };

  function spend(choice?: { draft: string; revision: string }) {
    const body = new FormData();
    for (const [name, value] of Object.entries(choice ?? {})) {
      body.set(name, value);
    }
    return POST(
      new NextRequest(getWithToken("a-token-value-long-enough").url, {
        method: "POST",
        body,
      }),
    );
  }

  beforeEach(() => {
    findUniqueMock.mockResolvedValue({
      id: "row-1",
      email: "a@b.c",
      expiresAt: new Date(Date.now() + 60_000),
      nextPath: "/create/review?syncDraft=1",
      draftPayload,
      draftUploadIds: ["logo-1"],
    });
    upsertMock.mockResolvedValue({ id: "u1", email: "a@b.c" });
    draftUpsertMock.mockResolvedValue({
      id: "d1",
      payload: draftPayload,
      updatedAt: new Date("2026-12-21T10:00:00.000Z"),
    });
    createSessionForUserMock.mockResolvedValue({
      token: "sess",
      expiresAt: new Date(),
    });
  });

  it("saves the draft to the account, says which save it made and links its images", async () => {
    const res = await spend();
    expect(res.headers.get("location")).toBe(
      "https://x.test/create/review?syncDraft=1&draftRevision=2026-12-21T10%3A00%3A00.000Z",
    );
    expect(draftUpsertMock).toHaveBeenCalledWith({
      where: { userId: "u1" },
      create: { userId: "u1", payload: draftPayload },
      update: { payload: draftPayload },
    });
    expect(claimUploadsForDraftMock).toHaveBeenCalledWith({
      draftId: "d1",
      payload: draftPayload,
      userId: "u1",
      linkUploadIds: ["logo-1"],
    });
  });

  it("logs nobody in when the draft's files cannot be linked", async () => {
    claimUploadsForDraftMock.mockRejectedValue(new Error("database"));
    const res = await spend();
    expect(res.headers.get("location")).toContain("/login?error=server");
    expect(createSessionForUserMock).not.toHaveBeenCalled();
  });

  it("does not replace a fuller account draft with an empty one", async () => {
    findUniqueMock.mockResolvedValue({
      id: "row-1",
      email: "a@b.c",
      expiresAt: new Date(Date.now() + 60_000),
      nextPath: null,
      draftPayload: { currentStep: "review" },
    });
    draftFindUniqueMock.mockResolvedValue({
      id: "d1",
      payload: { title: "Kept" },
      updatedAt: new Date(),
    });
    const res = await spend();
    expect(res.status).toBe(303);
    expect(draftUpsertMock).not.toHaveBeenCalled();
    expect(setSessionCookieMock).toHaveBeenCalled();
  });

  it("says the link is spent when a second request loses the race", async () => {
    deleteMock.mockResolvedValue({ count: 0 });
    const res = await spend();
    expect(res.headers.get("location")).toContain("error=invalid_link");
    expect(upsertMock).not.toHaveBeenCalled();
    expect(createSessionForUserMock).not.toHaveBeenCalled();
  });

  describe("when the account has another draft", () => {
    const revision = "2026-12-20T10:00:00.000Z";
    const keep = { draft: "keep", revision };
    const replace = { draft: "replace", revision };

    beforeEach(() => {
      draftFindUniqueMock.mockResolvedValue({
        id: "d1",
        payload: { title: "Mill Lane" },
        updatedAt: new Date(revision),
      });
    });

    it.each([
      ["nothing was chosen", undefined],
      ["the choice is not one of the two", { ...keep, draft: "both" }],
      [
        "the draft was saved again before Keep",
        { ...keep, revision: "2026-12-19T10:00:00.000Z" },
      ],
      [
        "the draft was saved again before the other button",
        { ...replace, revision: "2026-12-19T10:00:00.000Z" },
      ],
    ])("asks and logs nobody in when %s", async (_, choice) => {
      const res = await spend(choice);
      expect(res.status).toBe(303);
      expect(res.headers.get("location")).toBe(
        "https://x.test/login/confirm?token=a-token-value-long-enough",
      );
      expect(draftUpsertMock).not.toHaveBeenCalled();
      expect(createSessionForUserMock).not.toHaveBeenCalled();
      expect(setSessionCookieMock).not.toHaveBeenCalled();
    });

    it.each([keep, replace])(
      "writes and spends nothing when the draft it was asked about is gone ($draft)",
      async (choice) => {
        draftFindUniqueMock.mockResolvedValue(null);
        const res = await spend(choice);
        expect(res.status).toBe(303);
        expect(res.headers.get("location")).toBe(
          "https://x.test/login/confirm?token=a-token-value-long-enough&draft=gone",
        );
        expect(draftUpsertMock).not.toHaveBeenCalled();
        expect(createSessionForUserMock).not.toHaveBeenCalled();
        expect(setSessionCookieMock).not.toHaveBeenCalled();
      },
    );

    it("keeps the account's draft and opens Profile", async () => {
      const res = await spend(keep);
      expect(res.headers.get("location")).toBe("https://x.test/profile");
      expect(draftUpsertMock).not.toHaveBeenCalled();
      expect(claimUploadsForDraftMock).not.toHaveBeenCalled();
      expect(setSessionCookieMock).toHaveBeenCalled();
    });

    it("puts the link's draft in its place", async () => {
      const res = await spend(replace);
      expect(res.headers.get("location")).toContain(
        "https://x.test/create/review?syncDraft=1",
      );
      expect(draftUpsertMock).toHaveBeenCalledWith({
        where: { userId: "u1" },
        create: { userId: "u1", payload: draftPayload },
        update: { payload: draftPayload },
      });
      expect(setSessionCookieMock).toHaveBeenCalled();
    });
  });
});
