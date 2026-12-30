import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearBrowserRuleData } from "../../app/(app)/create/utils/clearBrowserRuleData";
import { fetchAuthSession, logout } from "../../lib/create/api";
import {
  forgetKeptShare,
  keepShare,
  takeKeptShare,
  type KeptShare,
} from "../../lib/create/keptShare";
import { MAGIC_LINK_TTL_MS } from "../../lib/privacyRetention";

const KEY = "createFlow.keptShare";
const TEN_MINUTES = 10 * 60 * 1000;
const OWNER = "ana@example.org";
const share: KeptShare = {
  invite: "sam@example.org",
  question: "confirm",
  communityAgreed: true,
  removing: null,
};

describe("what Share keeps for a login", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    keepShare("r1", OWNER, share);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const answerSession = (user: { id: string; email: string } | null) =>
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ user })),
    );

  it("comes back once, however the address is written", () => {
    expect(takeKeptShare("r1", "Ana@Example.org")).toEqual(share);
    expect(takeKeptShare("r1", OWNER)).toBeNull();
  });

  it.each([
    ["another Rule", "r2", OWNER],
    ["another account", "r1", "kim@example.org"],
  ])("is deleted when %s asks for it", (_who, ruleId, email) => {
    expect(takeKeptShare(ruleId, email)).toBeNull();
    expect(localStorage).toHaveLength(0);
  });

  it("is deleted after 60 minutes while the page stays open", () => {
    vi.advanceTimersByTime(MAGIC_LINK_TTL_MS - 1);
    expect(localStorage).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(localStorage).toHaveLength(0);
  });

  /** A reload loses the timers of the page before. `clearAllTimers` also sets the time back. */
  function reload() {
    const now = Date.now();
    vi.clearAllTimers();
    vi.setSystemTime(now);
    return fetchAuthSession();
  }

  it.each([
    [
      "the server says who is logged in",
      async () => Response.json({ user: null }),
    ],
    ["the server fails", async () => new Response(null, { status: 500 })],
    ["the browser is offline", () => Promise.reject(new TypeError("offline"))],
    ["no answer comes", () => new Promise<Response>(() => undefined)],
  ])(
    "is deleted at its own hour after a reload when %s",
    async (_what, answer) => {
      vi.stubGlobal("fetch", vi.fn(answer));
      vi.advanceTimersByTime(TEN_MINUTES);
      void reload();
      await vi.advanceTimersByTimeAsync(MAGIC_LINK_TTL_MS - TEN_MINUTES - 1);
      expect(localStorage).toHaveLength(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(localStorage).toHaveLength(0);
    },
  );

  it("has one timer, however often a page checks", async () => {
    answerSession(null);
    await reload();
    await fetchAuthSession();
    keepShare("r1", OWNER, share);
    expect(vi.getTimerCount()).toBe(1);
  });

  it.each([
    ["this page", () => keepShare("r1", OWNER, share)],
    [
      "another tab",
      () => {
        const stored = JSON.parse(localStorage.getItem(KEY) ?? "null");
        localStorage.setItem(
          KEY,
          JSON.stringify({ ...stored, keptAt: Date.now() }),
        );
      },
    ],
  ])("gets its own hour when %s stores a second one", (_who, keepAgain) => {
    vi.advanceTimersByTime(TEN_MINUTES);
    keepAgain();
    vi.advanceTimersByTime(MAGIC_LINK_TTL_MS - 1);
    expect(localStorage).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(localStorage).toHaveLength(0);
  });

  it("is too old when the clock was set back", async () => {
    vi.setSystemTime(Date.now() - TEN_MINUTES);
    const stored = localStorage.getItem(KEY) ?? "";
    expect(takeKeptShare("r1", OWNER)).toBeNull();
    localStorage.setItem(KEY, stored);
    answerSession(null);
    await reload();
    expect(localStorage).toHaveLength(0);
  });

  it("is deleted by the first page opened after 60 minutes", async () => {
    vi.clearAllTimers();
    vi.setSystemTime(Date.now() + MAGIC_LINK_TTL_MS);
    answerSession(null);
    await fetchAuthSession();
    expect(localStorage).toHaveLength(0);
  });

  it("does not come back after 60 minutes", () => {
    vi.clearAllTimers();
    vi.setSystemTime(Date.now() + MAGIC_LINK_TTL_MS);
    expect(takeKeptShare("r1", OWNER)).toBeNull();
    expect(localStorage).toHaveLength(0);
  });

  it.each([
    ["nobody is logged in", null, true],
    ["its owner is logged in", { id: "u1", email: OWNER }, true],
    [
      "another account is logged in",
      { id: "u2", email: "kim@example.org" },
      false,
    ],
  ])("on a page where %s", async (_who, user, isKept) => {
    answerSession(user);
    await fetchAuthSession();
    expect(localStorage.getItem(KEY) !== null).toBe(isKept);
  });

  it("is deleted by Log out, also when the answer is lost", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    await logout();
    expect(localStorage).toHaveLength(0);
  });

  it("stays while Log out names an account, until the caller forgets it", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    await logout("u1");
    expect(localStorage.getItem(KEY)).not.toBeNull();
  });

  it("is deleted with the account", () => {
    clearBrowserRuleData();
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("does without storage", () => {
    vi.stubGlobal("localStorage", undefined);
    expect(() => keepShare("r1", OWNER, share)).not.toThrow();
    expect(takeKeptShare("r1", OWNER)).toBeNull();
    expect(() => forgetKeptShare()).not.toThrow();
  });
});
