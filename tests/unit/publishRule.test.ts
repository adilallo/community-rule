import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { publishRule, updatePublishedRule } from "../../lib/create/api";

const input = {
  title: "T",
  document: { sections: [] as unknown[] },
};

describe("publishRule", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("returns ok on 200 with rule", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ rule: { id: "r1", title: "T" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    const result = await publishRule(input);
    expect(result).toEqual({ ok: true, id: "r1", title: "T" });
  });

  it("names the account the page shows, and tells another one apart", async () => {
    const fetchMock = vi.fn(async (_url: string, _init: RequestInit) =>
      Response.json(
        { error: { code: "other_account", message: "Another" } },
        { status: 409 },
      ),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    expect(await publishRule(input, "user-1")).toMatchObject({
      ok: false,
      status: 409,
      isOtherAccount: true,
    });
    await publishRule(input);
    expect(
      fetchMock.mock.calls.map(([, init]) =>
        new Headers(init.headers).get("X-Shown-Account"),
      ),
    ).toEqual(["user-1", null]);
  });

  it("sends a guest's finish id and the time of the press", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(Response.json({ rule: { id: "r1", title: "T" } }));
    globalThis.fetch = fetchMock;
    await publishRule({ ...input, finishId: "finish-1", finishPressedAt: 2 });
    expect(JSON.parse(fetchMock.mock.lastCall?.[1].body)).toMatchObject({
      finishId: "finish-1",
      finishPressedAt: 2,
    });
  });

  it("passes on the saved Rule when a guest's answers did not replace it", async () => {
    const kept = {
      summary: "Edited",
      document: { answer: "edited" },
      agreement: {
        recorded: true,
        date: "25 April 2027",
        how: null,
        changed: true,
      },
    };
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(
        Response.json({ rule: { id: "r1", title: "T2", ...kept }, kept: true }),
      );
    expect(
      await publishRule({ ...input, finishId: "finish-1", finishPressedAt: 2 }),
    ).toEqual({
      ok: true,
      id: "r1",
      title: "T2",
      kept,
    });
  });

  it.each([[true], [undefined]])(
    "passes on whether the logo was left out: %s",
    async (logoRemoved) => {
      const told = logoRemoved ? { logoRemoved } : {};
      globalThis.fetch = vi
        .fn()
        .mockResolvedValueOnce(
          Response.json({ rule: { id: "r1", title: "T" }, ...told }),
        )
        .mockResolvedValueOnce(Response.json({ ok: true, ...told }));
      expect(await publishRule(input)).toEqual({
        ok: true,
        id: "r1",
        title: "T",
        ...told,
      });
      expect(await updatePublishedRule("r1", input)).toEqual({
        ok: true,
        ...told,
      });
    },
  );

  it("passes on which files are gone", async () => {
    const missingFiles = ["/api/uploads/one"];
    globalThis.fetch = vi.fn().mockImplementation(async () =>
      Response.json(
        {
          error: { code: "file_missing", message: "Gone" },
          details: { missingFiles: [...missingFiles, 4] },
        },
        { status: 422 },
      ),
    );
    const refused = { ok: false, error: "Gone", status: 422, missingFiles };
    expect(await publishRule(input)).toEqual(refused);
    expect(await updatePublishedRule("r1", input)).toEqual(refused);
  });

  it("passes createdAt when the API includes it", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          rule: {
            id: "r1",
            title: "T",
            createdAt: "2026-11-08T00:00:00.000Z",
          },
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json" },
        },
      ),
    );
    const result = await publishRule(input);
    expect(result).toEqual({
      ok: true,
      id: "r1",
      title: "T",
      createdAt: "2026-11-08T00:00:00.000Z",
    });
  });

  it("does not throw when body is empty (e.g. connection reset)", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response("", {
        status: 503,
        statusText: "Service Unavailable",
      }),
    );
    const result = await publishRule(input);
    expect(result.ok).toBe(false);
    if (result.ok === false) {
      expect(result.status).toBe(503);
      expect(result.error).toBe("Service Unavailable");
    }
  });

  it("parses validation error when JSON present", async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { code: "validation_error", message: "title required" },
        }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      ),
    );
    const result = await publishRule(input);
    expect(result).toEqual({
      ok: false,
      error: "title required",
      status: 400,
    });
  });

  it("returns network message when fetch rejects", async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new Error("offline"));
    const result = await publishRule(input);
    expect(result).toEqual({
      ok: false,
      error: "Something went wrong. Check your connection and try again.",
    });
  });

  it("sends a message only together with addresses", async () => {
    const fetchMock = vi.fn(
      async (_url: string, _init: RequestInit) =>
        new Response(JSON.stringify({ rule: { id: "r1", title: "T" } })),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const inviteMessage = "We meet Sunday.";
    const stakeholderEmails = ["rosa@example.org"];
    await publishRule({ ...input, stakeholderEmails, inviteMessage });
    await publishRule({ ...input, stakeholderEmails, inviteMessage: "" });
    await publishRule({ ...input, inviteMessage });

    expect(
      fetchMock.mock.calls.map(([, init]) => JSON.parse(String(init.body))),
    ).toEqual([
      { ...input, stakeholderEmails, inviteMessage },
      { ...input, stakeholderEmails },
      input,
    ]);
  });

  it("names the draft it finishes and leaves out a time it cannot read", async () => {
    const fetchMock = vi.fn(
      async (_url: string, _init: RequestInit) =>
        new Response(JSON.stringify({ rule: { id: "r1", title: "T" } })),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;
    const revision = "2026-01-02T00:00:00.000Z";
    await publishRule({ ...input, draft: { revision, answers: "v1" } });
    await publishRule({ ...input, draft: { revision: "?", answers: "v1" } });
    await publishRule(input);

    expect(
      fetchMock.mock.calls.map(([, init]) => JSON.parse(String(init.body)).draft),
    ).toEqual([{ revision, answers: "v1" }, { answers: "v1" }, undefined]);
  });
});
