import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const isDatabaseConfiguredMock = vi.fn();
const getSessionUserMock = vi.fn();
const findUniqueMock = vi.fn();
const upsertMock = vi.fn();
const linkUploadsToDraftMock = vi.fn();

vi.mock("../../lib/server/env", () => ({
  isDatabaseConfigured: () => isDatabaseConfiguredMock(),
}));

vi.mock("../../lib/server/db", () => ({
  prisma: {
    ruleDraft: {
      findUnique: (...args: unknown[]) => findUniqueMock(...args),
      upsert: (...args: unknown[]) => upsertMock(...args),
      deleteMany: vi.fn(),
    },
  },
}));

vi.mock("../../lib/server/session", () => ({
  getSessionUser: () => getSessionUserMock(),
}));

vi.mock("../../lib/server/uploads/linkUploads", () => ({
  linkUploadsToDraft: (...args: unknown[]) => linkUploadsToDraftMock(...args),
}));

import { GET, PUT } from "../../app/api/drafts/me/route";

beforeEach(() => {
  isDatabaseConfiguredMock.mockReset();
  getSessionUserMock.mockReset();
  findUniqueMock.mockReset();
  upsertMock.mockReset();
  linkUploadsToDraftMock.mockReset();
  linkUploadsToDraftMock.mockResolvedValue(undefined);
});

describe("GET /api/drafts/me", () => {
  it("returns 503 with the canonical shape when the database is not configured", async () => {
    isDatabaseConfiguredMock.mockReturnValue(false);
    const res = await GET(
      new NextRequest("https://x.test/api/drafts/me"),
      undefined,
    );
    expect(res.status).toBe(503);
    const body = (await res.json()) as {
      error: { code: string; message: string };
    };
    expect(body.error.code).toBe("db_unavailable");
    expect(res.headers.get("x-request-id")).toBeTruthy();
  });

  it("returns 401 unauthorized with the canonical shape when no session user", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValueOnce(null);
    const res = await GET(
      new NextRequest("https://x.test/api/drafts/me"),
      undefined,
    );
    expect(res.status).toBe(401);
    const body = (await res.json()) as {
      error: { code: string; message: string };
    };
    expect(body.error).toEqual({
      code: "unauthorized",
      message: "Unauthorized",
    });
    expect(res.headers.get("x-request-id")).toBeTruthy();
    expect(findUniqueMock).not.toHaveBeenCalled();
  });

  it("forwards an incoming x-request-id on the response", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValueOnce(null);
    const res = await GET(
      new NextRequest("https://x.test/api/drafts/me", {
        headers: { "x-request-id": "req_drafts-1" },
      }),
      undefined,
    );
    expect(res.headers.get("x-request-id")).toBe("req_drafts-1");
  });

  it("returns the draft when present", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValueOnce({
      id: "u1",
      email: "x@y.test",
    });
    findUniqueMock.mockResolvedValueOnce({
      payload: { foo: 1 },
      updatedAt: new Date("2026-01-01T00:00:00Z"),
    });
    const res = await GET(
      new NextRequest("https://x.test/api/drafts/me"),
      undefined,
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      draft: { payload: { foo: number } } | null;
    };
    expect(body.draft?.payload).toEqual({ foo: 1 });
  });
});

describe("PUT /api/drafts/me", () => {
  it("rejects an empty remnant that would overwrite a fuller saved draft", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValueOnce({
      id: "u1",
      email: "x@y.test",
    });
    findUniqueMock.mockResolvedValueOnce({
      payload: {
        title: "Garden coop",
        selectedCoreValueIds: ["solidarity"],
        selectedCommunicationMethodIds: ["signal"],
      },
      updatedAt: new Date("2026-01-01T00:00:00Z"),
    });

    const res = await PUT(
      new NextRequest("https://x.test/api/drafts/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payload: {
            currentStep: "final-review",
            previewSurfaceColor: "hsl(12, 50%, 80%)",
          },
        }),
      }),
      undefined,
    );

    expect(res.status).toBe(409);
    const body = (await res.json()) as {
      error: { code: string; message: string };
    };
    expect(body.error.code).toBe("conflict");
    expect(upsertMock).not.toHaveBeenCalled();
  });

  it("saves a draft that still has progress", async () => {
    isDatabaseConfiguredMock.mockReturnValue(true);
    getSessionUserMock.mockResolvedValueOnce({
      id: "u1",
      email: "x@y.test",
    });
    findUniqueMock.mockResolvedValueOnce({
      payload: { title: "Garden" },
      updatedAt: new Date("2026-01-01T00:00:00Z"),
    });
    upsertMock.mockResolvedValueOnce({
      id: "draft-1",
      payload: { title: "Garden coop" },
      updatedAt: new Date("2026-01-02T00:00:00Z"),
    });

    const res = await PUT(
      new NextRequest("https://x.test/api/drafts/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          payload: { title: "Garden coop", selectedCoreValueIds: ["solidarity"] },
        }),
      }),
      undefined,
    );

    expect(res.status).toBe(200);
    expect(upsertMock).toHaveBeenCalled();
  });
});
