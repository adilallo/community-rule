import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearCopiedRuleIds,
  noteCopiedRuleId,
  readCopiedRuleIds,
} from "../../lib/create/copiedRuleIds";
import { duplicatePublishedRule } from "../../lib/create/api";

const KEY = "profile.copiedRuleIds";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe("copied Rule ids", () => {
  it("keeps the newest twenty and forgets them when asked", () => {
    for (let n = 1; n <= 25; n += 1) noteCopiedRuleId(`r${n}`);
    const ids = readCopiedRuleIds();
    expect(ids).toHaveLength(20);
    expect(ids[0]).toBe("r25");
    expect(ids).not.toContain("r5");

    clearCopiedRuleIds();
    expect(readCopiedRuleIds()).toEqual([]);
  });

  it.each(["not json", "null", '{"id":"r1"}', "[1,null]"])(
    "reads %s as nothing, and can still note a copy",
    (stored) => {
      localStorage.setItem(KEY, stored);
      expect(readCopiedRuleIds()).toEqual([]);
      noteCopiedRuleId("r1");
      expect(readCopiedRuleIds()).toEqual(["r1"]);
    },
  );

  it("does not note a copy that failed", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 500 })),
    );
    expect(await duplicatePublishedRule("r1")).toMatchObject({ ok: false });
    expect(readCopiedRuleIds()).toEqual([]);
  });

  it("still makes the copy when storage is off", async () => {
    for (const method of ["getItem", "setItem", "removeItem"] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new Error("denied");
      });
    }
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({ rule: { id: "r2", title: "Oak Street Garden 2" } }),
      ),
    );
    expect(await duplicatePublishedRule("r1")).toEqual({
      ok: true,
      id: "r2",
      title: "Oak Street Garden 2",
    });
    expect(readCopiedRuleIds()).toEqual([]);
    expect(() => clearCopiedRuleIds()).not.toThrow();
  });
});
