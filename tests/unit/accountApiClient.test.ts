import { afterEach, describe, expect, it, vi } from "vitest";
import {
  deleteAccount,
  deletePublishedRule,
  deleteServerDraft,
  deleteShownDraft,
  fetchAuthSession,
  fetchServerDraftForProfile,
  loadServerDraft,
  logout,
  offerRulesOfThisBrowser,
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
    requestEmailChange: () => requestEmailChange("maya@example.org", "user-1"),
    deletePublishedRule: () => deletePublishedRule("rule-1"),
    deleteAccount: () => deleteAccount("user-1"),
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

  it.each([
    [{ ok: true, invitedPeople: true }, true],
    [{ ok: true, invitedPeople: false }, false],
    [{ ok: true }, false],
  ])(
    "reads from %j whether a deleted Rule had invited people",
    async (body, invitedPeople) => {
      answer(200, JSON.stringify(body));
      expect(await deletePublishedRule("rule-1")).toEqual({
        ok: true,
        invitedPeople,
      });
    },
  );

  it("names the account it deletes", async () => {
    answer(200, '{"ok":true}');
    expect(await deleteAccount("user-1")).toEqual({ ok: true });
    const [url, init] = vi.mocked(fetch).mock.calls[0];
    expect(url).toBe("/api/user/me");
    expect(init).toMatchObject({
      method: "DELETE",
      headers: { "X-Shown-Account": "user-1" },
    });
  });

  it.each([
    [400, "refused"],
    [401, "refused"],
    [403, "refused"],
    [429, "refused"],
    [404, "unconfirmed"],
    [409, "unconfirmed"],
    [500, "unconfirmed"],
    [502, "unconfirmed"],
    [503, "unconfirmed"],
    [504, "unconfirmed"],
  ])("a deletion answered with %i is %s", async (status, reason) => {
    answer(status, "");
    expect(await deleteAccount("user-1")).toMatchObject({ ok: false, reason });
  });

  it("tells another account apart from other answers to a deletion", async () => {
    answer(409, JSON.stringify({ error: { code: "other_account" } }));
    expect(await deleteAccount("user-1")).toMatchObject({
      ok: false,
      reason: "anotherAccount",
    });
  });

  it("does not take a lost, cut off or foreign answer for a deletion", async () => {
    const cutOff = new ReadableStream({
      start: (body) => body.error(new TypeError("cut off")),
    });
    for (const reply of [
      () => Promise.reject(new TypeError("offline")),
      () => Promise.resolve(new Response(cutOff, { status: 200 })),
      () => Promise.resolve(new Response("<html>Hello</html>")),
    ]) {
      vi.stubGlobal("fetch", vi.fn(reply));
      expect(await deleteAccount("user-1")).toEqual({
        ok: false,
        error: PRODUCT_WORDS,
        reason: "unconfirmed",
      });
    }
  });

  it("still passes on a message written for the person", async () => {
    answer(
      400,
      JSON.stringify({
        error: { code: "validation_error", message: "That is your address." },
      }),
    );
    expect(
      await requestEmailChange("maya@example.org", "user-1"),
    ).toMatchObject({
      ok: false,
      error: "That is your address.",
    });
  });
});

describe("requestEmailChange", () => {
  it("names the account the page shows", async () => {
    const fetchMock = vi.fn(
      async (_url: string, _init: RequestInit) =>
        new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await requestEmailChange("maya@example.org", "user-1");
    await requestMagicLink("maya@example.org");

    const [change, login] = fetchMock.mock.calls.map(
      ([, init]) => new Headers(init.headers),
    );
    expect(change.get("X-Shown-Account")).toBe("user-1");
    expect(change.get("Content-Type")).toBe("application/json");
    expect(login.has("X-Shown-Account")).toBe(false);
  });

  it("tells another account apart from other refusals", async () => {
    answer(409, JSON.stringify({ error: { code: "other_account" } }));
    expect(
      await requestEmailChange("maya@example.org", "user-1"),
    ).toMatchObject({ ok: false, isOtherAccount: true });

    answer(409, JSON.stringify({ error: { code: "conflict" } }));
    expect(
      await requestEmailChange("maya@example.org", "user-1"),
    ).toMatchObject({ ok: false, isOtherAccount: false });
  });
});

describe("a request for an emailed link that gets no answer", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ["requestMagicLink", () => requestMagicLink("maya@example.org")],
    [
      "requestEmailChange",
      () => requestEmailChange("maya@example.org", "user-1"),
    ],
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
    expect(await respondToPendingGuestClaims("attach", ["r1"])).toEqual({
      ok: false,
    });
    expect(await deleteServerDraft()).toBe(false);
    expect(await loadServerDraft()).toEqual({ ok: false });
  });

  it("report a 503 as a failure", async () => {
    answer(503, databaseMissing);
    expect(await logout()).toEqual({ ok: false, isOtherAccount: false });
    expect(await deleteServerDraft()).toBe(false);
    expect(await loadServerDraft()).toEqual({ ok: false });
  });
});

describe("requests that apply only to the account the page shows", () => {
  const send = {
    loadServerDraft: (id?: string) => loadServerDraft(id),
    fetchServerDraftForProfile: (id?: string) => fetchServerDraftForProfile(id),
    deleteShownDraft: (id?: string) => deleteShownDraft(undefined, id),
    respondToPendingGuestClaims: (id?: string) =>
      respondToPendingGuestClaims("attach", ["r1"], id),
    logout: (id?: string) => logout(id),
  };

  it.each(Object.entries(send))("%s names it, or none", async (_name, call) => {
    const fetchMock = vi.fn(
      async (_url: string, _init: RequestInit) =>
        new Response(JSON.stringify({ draft: null }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await call("user-1");
    await call();
    expect(
      fetchMock.mock.calls.map(([, init]) =>
        new Headers(init.headers).get("X-Shown-Account"),
      ),
    ).toEqual(["user-1", null]);
  });

  it("tell another account apart from other refusals", async () => {
    const other = JSON.stringify({
      error: { code: "other_account", message: "Another" },
    });
    answer(409, other);
    expect(await send.loadServerDraft("user-1")).toEqual({
      ok: false,
      loggedOut: true,
    });
    answer(409, other);
    expect(await send.fetchServerDraftForProfile("user-1")).toBe(
      "otherAccount",
    );
    answer(409, other);
    expect(await send.deleteShownDraft("user-1")).toBe("otherAccount");
    answer(409, other);
    expect(await send.respondToPendingGuestClaims("user-1")).toEqual({
      ok: false,
      isOtherAccount: true,
    });
    answer(409, other);
    expect(await send.logout("user-1")).toEqual({
      ok: false,
      isOtherAccount: true,
    });

    const conflict = JSON.stringify({ error: { code: "conflict" } });
    answer(409, conflict);
    expect(await send.loadServerDraft("user-1")).toEqual({ ok: false });
    answer(409, conflict);
    expect(await send.fetchServerDraftForProfile("user-1")).toBeNull();
    answer(409, conflict);
    expect(await send.deleteShownDraft("user-1")).toBe("failed");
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

    answer(401, JSON.stringify({ error: { code: "unauthorized" } }));
    expect(await loadServerDraft()).toEqual({ ok: false, loggedOut: true });
  });

  it("names the save the answers came from, whatever an older save said", async () => {
    const updatedAt = "2026-01-02T00:00:00.000Z";
    answer(
      200,
      JSON.stringify({
        draft: {
          payload: {
            title: "Garden",
            serverDraftRevision: "2026-01-01T00:00:00.000Z",
          },
          updatedAt,
        },
      }),
    );
    expect(await loadServerDraft()).toEqual({
      ok: true,
      draft: {
        title: "Garden",
        serverDraftRevision: updatedAt,
        startCounted: true,
      },
    });

    // An empty draft stays empty, or it would look like answers to open.
    answer(200, JSON.stringify({ draft: { payload: {}, updatedAt } }));
    expect(await loadServerDraft()).toEqual({ ok: true, draft: {} });
  });
});

describe("deleteServerDraft", () => {
  it("names one save, or none to delete whatever is there", async () => {
    const fetchMock = vi.fn(
      async (_url: string, _init: RequestInit) =>
        new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);

    expect(await deleteServerDraft("2026-01-02T00:00:00.000Z")).toBe(true);
    expect(await deleteServerDraft()).toBe(true);

    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "/api/drafts/me?revision=2026-01-02T00%3A00%3A00.000Z",
      "/api/drafts/me",
    ]);
  });
});

describe("offerRulesOfThisBrowser", () => {
  it("names the account and returns the Rules", async () => {
    const rules = [{ id: "r1", title: "Garden norms" }];
    answer(200, JSON.stringify({ rules }));
    await expect(offerRulesOfThisBrowser("user-1")).resolves.toEqual(rules);
    const [, init] = vi.mocked(fetch).mock.calls[0]!;
    expect(init?.method).toBe("PUT");
    expect(new Headers(init?.headers).get("X-Shown-Account")).toBe("user-1");
  });

  it("tells another account apart", async () => {
    answer(409, JSON.stringify({ error: { code: "other_account" } }));
    await expect(offerRulesOfThisBrowser("user-1")).resolves.toBe(
      "otherAccount",
    );
  });

  it.each([
    ["an error", () => answer(503, databaseMissing)],
    ["an answer without a list", () => answer(200, "{}")],
    [
      "no answer",
      () =>
        vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline"))),
    ],
  ])("throws on %s", async (_name, reply) => {
    reply();
    await expect(offerRulesOfThisBrowser("user-1")).rejects.toThrow();
  });
});
