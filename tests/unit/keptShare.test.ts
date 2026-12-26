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
    ["nobody is logged in", null, 1],
    ["its owner is logged in", { id: "u1", email: OWNER }, 1],
    ["another account is logged in", { id: "u2", email: "kim@example.org" }, 0],
  ])("on a page where %s", async (_who, user, left) => {
    answerSession(user);
    await fetchAuthSession();
    expect(localStorage).toHaveLength(left);
  });

  it("is deleted by Log out, also when the answer is lost", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    await logout();
    expect(localStorage).toHaveLength(0);
  });

  it("is deleted with the account", () => {
    clearBrowserRuleData();
    expect(localStorage.getItem("createFlow.keptShare")).toBeNull();
  });

  it("does without storage", () => {
    vi.stubGlobal("localStorage", undefined);
    expect(() => keepShare("r1", OWNER, share)).not.toThrow();
    expect(takeKeptShare("r1", OWNER)).toBeNull();
    expect(() => forgetKeptShare()).not.toThrow();
  });
});
