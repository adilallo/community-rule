import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { saveDraftToServer } from "../../lib/create/api";
import type { CreateFlowState } from "../../app/(app)/create/types";

const minimalState: CreateFlowState = {};

describe("saveDraftToServer", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("returns ok true on 200", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ draft: { payload: {}, updatedAt: "" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    const result = await saveDraftToServer(minimalState);
    expect(result).toEqual({ ok: true });
  });

  it("returns message from validation error body", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { code: "validation_error", message: "Payload invalid" },
        }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      ),
    );
    const result = await saveDraftToServer(minimalState);
    expect(result).toEqual({
      ok: false,
      message: "Payload invalid",
      status: 400,
    });
  });

  it("returns message from 413 payload_too_large", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: "payload_too_large",
            message: "Request body must be at most 524288 bytes",
          },
        }),
        { status: 413, headers: { "Content-Type": "application/json" } },
      ),
    );
    const result = await saveDraftToServer(minimalState);
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.message).toContain("524288");
      expect(result.status).toBe(413);
    }
  });

  it("returns Unauthorized string from 401 legacy shape", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    );
    const result = await saveDraftToServer(minimalState);
    expect(result).toEqual({
      ok: false,
      message: "Unauthorized",
      status: 401,
    });
  });

  it("passes on which other draft was in the way", async () => {
    const anotherDraft = "2026-01-02T00:00:00.000Z";
    globalThis.fetch = vi.fn().mockResolvedValue(
      Response.json(
        {
          error: { code: "conflict", message: "Another draft" },
          details: { anotherDraft },
        },
        { status: 409 },
      ),
    );
    expect(await saveDraftToServer(minimalState)).toEqual({
      ok: false,
      message: "Another draft",
      status: 409,
      anotherDraft,
    });
  });

  it("names the account the page shows, and tells another one apart", async () => {
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) =>
      Response.json(
        { error: { code: "other_account", message: "Another" } },
        { status: 409 },
      ),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    expect(await saveDraftToServer(minimalState, "user-1")).toEqual({
      ok: false,
      message: "Another",
      status: 409,
      isOtherAccount: true,
    });
    await saveDraftToServer(minimalState);
    expect(
      fetchMock.mock.calls.map(([, init]) =>
        new Headers(init.headers).get("X-Shown-Account"),
      ),
    ).toEqual(["user-1", null]);
  });

  it("falls back when error body is not JSON", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response("not json", {
        status: 500,
        statusText: "Internal Server Error",
      }),
    );
    const result = await saveDraftToServer(minimalState);
    expect(result).toEqual({
      ok: false,
      message: "Internal Server Error",
      status: 500,
    });
  });

  it("returns network message when fetch rejects", async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error("offline"));
    const result = await saveDraftToServer(minimalState);
    expect(result).toEqual({
      ok: false,
      message: "Something went wrong. Check your connection and try again.",
    });
  });

  it("passes on which save it was, and no save when nothing was stored", async () => {
    const updatedAt = "2026-01-02T00:00:00.000Z";
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ draft: { payload: {}, updatedAt } })),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ draft: null, alreadyFinished: true })),
      );
    expect(await saveDraftToServer(minimalState)).toEqual({
      ok: true,
      revision: updatedAt,
    });
    expect(await saveDraftToServer(minimalState)).toEqual({ ok: true });
  });
});
