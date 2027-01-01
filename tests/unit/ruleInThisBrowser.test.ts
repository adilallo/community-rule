import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const hashes = vi.hoisted(() => vi.fn());
const findNewest = vi.hoisted(() => vi.fn());
const accountId = vi.hoisted(() => vi.fn());
const hasDatabase = vi.hoisted(() => vi.fn());

vi.mock("../../lib/server/env", () => ({ isDatabaseConfigured: hasDatabase }));
vi.mock("../../lib/server/guestRuleClaim", () => ({
  snapshotGuestClaimHashesFromCookie: hashes,
  findNewestGuestRule: findNewest,
}));
vi.mock("../../lib/server/navAuth", () => ({
  getNavAuthAccountId: accountId,
  NAV_AUTH_LIMIT_MS: 1_000,
}));

import { loadRuleInThisBrowser } from "../../lib/server/ruleInThisBrowser";

const RULE = { id: "r1", title: "Oak Street Garden" };

beforeEach(() => {
  vi.useFakeTimers();
  hasDatabase.mockReset().mockReturnValue(true);
  hashes.mockReset().mockResolvedValue(["h1", "h2"]);
  accountId.mockReset().mockResolvedValue(null);
  findNewest.mockReset().mockResolvedValue(RULE);
});
afterEach(() => {
  vi.useRealTimers();
});

describe("loadRuleInThisBrowser", () => {
  it("finds the Rule for someone who is not logged in", async () => {
    await expect(loadRuleInThisBrowser()).resolves.toEqual(RULE);
    expect(findNewest).toHaveBeenCalledWith(["h1", "h2"]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("asks the database nothing when no Rule was finished here", async () => {
    hashes.mockResolvedValue([]);
    await expect(loadRuleInThisBrowser()).resolves.toBeNull();
    expect(findNewest).not.toHaveBeenCalled();
    expect(accountId).not.toHaveBeenCalled();
  });

  it("asks nothing when there is no database", async () => {
    hasDatabase.mockReturnValue(false);
    await expect(loadRuleInThisBrowser()).resolves.toBeNull();
    expect(findNewest).not.toHaveBeenCalled();
  });

  it.each([
    ["somebody is logged in", "u1"],
    ["the login could not be read", undefined],
  ])("shows nothing when %s", async (_when, id) => {
    accountId.mockResolvedValue(id);
    await expect(loadRuleInThisBrowser()).resolves.toBeNull();
  });

  it("shows nothing when the Rule cannot be looked up", async () => {
    findNewest.mockRejectedValue(new Error("no database"));
    await expect(loadRuleInThisBrowser()).resolves.toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("waits no longer than the header does", async () => {
    findNewest.mockReturnValue(new Promise(() => {}));
    const answer = vi.fn();
    void loadRuleInThisBrowser().then(answer);
    await vi.advanceTimersByTimeAsync(999);
    expect(answer).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(answer).toHaveBeenCalledWith(null);
  });
});
