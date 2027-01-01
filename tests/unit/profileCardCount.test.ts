import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NAV_AUTH_LIMIT_MS } from "../../lib/server/navAuth";
import { getProfileCardCount } from "../../lib/server/profileCardCount";
import { listProfileRulesForUser } from "../../lib/server/publishedRules";

const getSessionUser = vi.hoisted(() => vi.fn());
const isDatabaseConfigured = vi.hoisted(() => vi.fn(() => true));
const db = vi.hoisted(() => ({
  publishedRule: { count: vi.fn(), findMany: vi.fn(async () => []) },
  ruleStakeholder: { findMany: vi.fn(async () => []) },
  ruleDraft: { count: vi.fn() },
}));

vi.mock("next/cache", () => ({ unstable_noStore: () => {} }));
vi.mock("../../lib/server/db", () => ({ prisma: db }));
vi.mock("../../lib/server/env", () => ({ isDatabaseConfigured }));
vi.mock("../../lib/server/session", () => ({ getSessionUser }));

function account(rows: { listed: number; owned: number; drafts: number }) {
  getSessionUser.mockResolvedValue({ id: "u1" });
  db.publishedRule.count.mockImplementation(async ({ where }) =>
    "OR" in where ? rows.listed : rows.owned,
  );
  db.ruleDraft.count.mockResolvedValue(rows.drafts);
}

describe("getProfileCardCount", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    isDatabaseConfigured.mockReturnValue(true);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ["nothing", { listed: 0, owned: 0, drafts: 0 }, 0, 0],
    ["a draft", { listed: 0, owned: 0, drafts: 1 }, 1, 0],
    ["two Rules and a draft", { listed: 2, owned: 2, drafts: 1 }, 3, 0],
    ["an own and an invited Rule", { listed: 2, owned: 1, drafts: 0 }, 1, 1],
    ["a draft and an invited Rule", { listed: 1, owned: 0, drafts: 1 }, 1, 1],
    ["two invited Rules", { listed: 2, owned: 0, drafts: 0 }, 0, 2],
  ])("counts %s", async (_name, rows, own, belongTo) => {
    account(rows);
    await expect(getProfileCardCount()).resolves.toEqual({
      own,
      hasDraft: rows.drafts > 0,
      belongTo,
    });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("asks for the Rules the list would show", async () => {
    account({ listed: 1, owned: 1, drafts: 0 });
    await getProfileCardCount();
    await listProfileRulesForUser("u1", null);
    const where = (query: { mock: { calls: unknown[][] } }) =>
      (query.mock.calls[0][0] as { where: unknown }).where;
    expect(db.publishedRule.count).toHaveBeenCalledWith({
      where: {
        OR: [
          where(db.publishedRule.findMany),
          { stakeholders: { some: where(db.ruleStakeholder.findMany) } },
        ],
      },
    });
  });

  it("asks nothing and knows nothing without a login", async () => {
    getSessionUser.mockResolvedValue(null);
    await expect(getProfileCardCount()).resolves.toBeUndefined();
    isDatabaseConfigured.mockReturnValue(false);
    await expect(getProfileCardCount()).resolves.toBeUndefined();
    expect(db.publishedRule.count).not.toHaveBeenCalled();
    expect(db.ruleDraft.count).not.toHaveBeenCalled();
  });

  it("knows nothing when a count or the login cannot be read", async () => {
    account({ listed: 1, owned: 1, drafts: 0 });
    db.ruleDraft.count.mockRejectedValue(new Error("no database"));
    await expect(getProfileCardCount()).resolves.toBeUndefined();
    getSessionUser.mockRejectedValue(new Error("no database"));
    await expect(getProfileCardCount()).resolves.toBeUndefined();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("waits for the login and the counts together no longer than the header", async () => {
    account({ listed: 1, owned: 1, drafts: 0 });
    getSessionUser.mockImplementation(
      () =>
        new Promise((resolve) =>
          setTimeout(() => resolve({ id: "u1" }), NAV_AUTH_LIMIT_MS - 100),
        ),
    );
    let fail = (_error: Error) => {};
    db.ruleDraft.count.mockReturnValue(
      new Promise((_resolve, reject) => (fail = reject)),
    );
    const answer = vi.fn();
    const asked = getProfileCardCount().then(answer);
    await vi.advanceTimersByTimeAsync(NAV_AUTH_LIMIT_MS - 1);
    expect(db.ruleDraft.count).toHaveBeenCalled();
    expect(answer).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    await asked;
    expect(answer).toHaveBeenCalledWith(undefined);
    // A failure after that reaches nobody.
    fail(new Error("connection lost"));
    await vi.advanceTimersByTimeAsync(0);
  });
});
