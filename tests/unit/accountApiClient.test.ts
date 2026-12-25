import { afterEach, describe, expect, it, vi } from "vitest";
import {
  deleteAccount,
  deletePublishedRule,
  deleteServerDraft,
  fetchAuthSession,
  loadServerDraft,
  logout,
  requestEmailChange,
  requestMagicLink,
  respondToPendingGuestClaims,
} from "../../lib/create/api";

const PRODUCT_WORDS =
  "Something went wrong. Check your connection and try again.";

function answer(status: number, body: string) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(body, { status })),
  );
}

const databaseMissing = JSON.stringify({
  error: {
    code: "db_unavailable",
    message: "Database is not configured (CLOUDRON_POSTGRESQL_URL).",
  },
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("calls whose error text reaches a person", () => {
  const calls = {
    requestMagicLink: () => requestMagicLink("maya@example.org"),
    requestEmailChange: () => requestEmailChange("maya@example.org"),
    deletePublishedRule: () => deletePublishedRule("rule-1"),
    deleteAccount: () => deleteAccount(),
  };

  it.each(Object.entries(calls))(
    "%s gives product words for a 503, a broken body and a lost connection",
    async (_name, call) => {
      answer(503, databaseMissing);
      expect(await call()).toMatchObject({ ok: false, error: PRODUCT_WORDS });

      answer(502, "<html>Bad gateway</html>");
      expect(await call()).toMatchObject({ ok: false, error: PRODUCT_WORDS });

      vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
      expect(await call()).toMatchObject({ ok: false, error: PRODUCT_WORDS });
    },
  );

  it("still passes on a message written for the person", async () => {
    answer(
      400,
      JSON.stringify({
        error: { code: "validation_error", message: "That is your address." },
      }),
    );
    expect(await requestEmailChange("maya@example.org")).toMatchObject({
      ok: false,
      error: "That is your address.",
    });
  });
});

describe("a request for an emailed link that gets no answer", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ["requestMagicLink", () => requestMagicLink("maya@example.org")],
    ["requestEmailChange", () => requestEmailChange("maya@example.org")],
  ])("%s stops waiting after 20 seconds", async (_name, call) => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener("abort", () =>
              reject(new DOMException("Aborted", "AbortError")),
            );
          }),
      ),
    );
    const settled = vi.fn();
    const result = call().then(settled);

    await vi.advanceTimersByTimeAsync(19_900);
    expect(settled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    await result;
    expect(settled).toHaveBeenCalledWith({ ok: false, error: PRODUCT_WORDS });
  });
});

describe("a draft request that gets no answer", () => {
  it.each([
    ["the request", () => new Promise<Response>(() => {})],
    [
      "the rest of the answer",
      async () => new Response(new ReadableStream(), { status: 200 }),
    ],
  ])("stops waiting for %s after 20 seconds", async (_name, respond) => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        const aborted = new Promise<never>((_resolve, reject) => {
          init.signal?.addEventListener("abort", () =>
            reject(new DOMException("Aborted", "AbortError")),
          );
        });
        const res = await Promise.race([respond(), aborted]);
        res.json = () => aborted;
        res.text = () => aborted;
        return res;
      }),
    );
    const settled = vi.fn();
    void loadServerDraft().then(settled);

    await vi.advanceTimersByTimeAsync(19_900);
    expect(settled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(settled).toHaveBeenCalledWith({ ok: false });
  });
});

describe("calls that report only whether they worked", () => {
  it("never throw", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    expect(await logout()).toEqual({ ok: false });
    expect(await fetchAuthSession()).toEqual({ user: null, failed: true });
    expect(await respondToPendingGuestClaims("attach")).toEqual({ ok: false });
    expect(await deleteServerDraft()).toBe(false);
    expect(await loadServerDraft()).toEqual({ ok: false });
  });

  it("report a 503 as a failure", async () => {
    answer(503, databaseMissing);
    expect(await logout()).toEqual({ ok: false });
    expect(await deleteServerDraft()).toBe(false);
    expect(await loadServerDraft()).toEqual({ ok: false });
  });
});

describe("loadServerDraft", () => {
  it("tells an account without a draft from one that cannot be read", async () => {
    answer(200, JSON.stringify({ draft: null }));
    expect(await loadServerDraft()).toEqual({ ok: true, draft: null });

    answer(200, JSON.stringify({ draft: { payload: { title: "Garden" } } }));
    expect(await loadServerDraft()).toMatchObject({
      ok: true,
      draft: { title: "Garden" },
    });
  });
});
