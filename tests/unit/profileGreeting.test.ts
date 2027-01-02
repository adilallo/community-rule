import { afterEach, describe, expect, it, vi } from "vitest";
import {
  hadRuleAtLastVisit,
  profileGreeting,
  readLastProfileVisit,
  writeLastProfileVisit,
} from "../../app/(app)/profile/utils/profileGreeting";
import type { MyPublishedRule } from "../../lib/create/api";
import { rememberLastAccount } from "../../lib/create/draftAccount";

const HOUR = 60 * 60 * 1000;
const NOW = Date.parse("2026-12-23T12:00:00.000Z");
const ago = (hours: number) => new Date(NOW - hours * HOUR).toISOString();

function rule(
  hoursAgo: number,
  role: MyPublishedRule["role"] = "owner",
  id = "r1",
): MyPublishedRule {
  return {
    id,
    title: "Oak Street Garden",
    summary: null,
    role,
    createdAt: ago(hoursAgo),
    updatedAt: ago(hoursAgo),
    logoUrl: null,
    surfaceColor: null,
  };
}

const copied = rule(1, "owner", "copy");
const noDraft = { hasDraft: false } as const;
const draft = (hoursAgo: number) => ({
  hasDraft: true as const,
  updatedAt: ago(hoursAgo),
  state: {},
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("profileGreeting", () => {
  it.each([
    ["an empty account", [], noDraft, null, "first"],
    ["a draft saved a moment ago", [], draft(1), null, "first"],
    ["only an invited Rule", [rule(1, "stakeholder")], noDraft, null, "first"],
    ["a Rule just finished", [rule(1)], noDraft, null, "finished"],
    ["a Rule finished since the last visit", [rule(1)], noDraft, 5, "finished"],
    ["a Rule already seen", [rule(5)], noDraft, 1, "return"],
    ["a Rule finished days ago", [rule(72)], noDraft, 200, "return"],
    ["an old Rule on a new device", [rule(72)], noDraft, null, "return"],
    ["an old draft on a new device", [], draft(72), null, "return"],
    ["an empty account seen before", [], noDraft, 5, "return"],
    ["a first Rule that is a copy", [copied], noDraft, null, "return"],
    ["a copy made since the last visit", [copied], noDraft, 5, "return"],
    ["a copy and a finished Rule", [copied, rule(1)], noDraft, 5, "finished"],
    ["a copy and a Rule already seen", [copied, rule(9)], noDraft, 5, "return"],
  ] as const)("%s", (_name, rules, savedDraft, visitHoursAgo, expected) => {
    expect(
      profileGreeting({
        rules: [...rules],
        copiedRuleIds: ["copy"],
        draft: savedDraft,
        lastVisit: visitHoursAgo === null ? null : NOW - visitHoursAgo * HOUR,
        now: NOW,
      }),
    ).toBe(expected);
  });
});

describe("last Profile visit", () => {
  it("belongs to one account", () => {
    const visit = { at: NOW, hadRule: true };
    writeLastProfileVisit("u1", visit);
    expect(readLastProfileVisit("u1")).toEqual(visit);
    expect(readLastProfileVisit("u2")).toBeNull();
  });

  it("tells of an earlier Rule only for the account last seen here", () => {
    writeLastProfileVisit("u1", { at: NOW, hadRule: true });
    expect(hadRuleAtLastVisit()).toBe(false);
    rememberLastAccount({ id: "u1", email: "ana@example.org" });
    expect(hadRuleAtLastVisit()).toBe(true);
    writeLastProfileVisit("u1", { at: NOW, hadRule: false });
    expect(hadRuleAtLastVisit()).toBe(false);
    writeLastProfileVisit("u2", { at: NOW, hadRule: true });
    expect(hadRuleAtLastVisit()).toBe(false);
  });

  it("reads a visit stored before Rules were remembered", () => {
    localStorage.setItem(
      "profile.lastVisit",
      JSON.stringify({ userId: "u1", at: NOW }),
    );
    expect(readLastProfileVisit("u1")).toEqual({ at: NOW, hadRule: false });
  });

  it("reads as no visit when storage is off or holds something else", () => {
    localStorage.setItem("profile.lastVisit", "not json");
    expect(readLastProfileVisit("u1")).toBeNull();
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    expect(() =>
      writeLastProfileVisit("u1", { at: NOW, hadRule: true }),
    ).not.toThrow();
    expect(readLastProfileVisit("u1")).toBeNull();
  });
});
