import { afterEach, describe, expect, it, vi } from "vitest";
import { guestFinishId } from "../../app/(app)/create/utils/guestFinishId";
import { clearAnonymousCreateFlowStorage } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { seedContinuedDraftLocalStorage } from "../../app/(app)/create/utils/seedContinuedDraftLocalStorage";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("guestFinishId", () => {
  it("is 256 random bits, kept apart from the draft a login link carries", () => {
    const id = guestFinishId();
    expect(id).toMatch(/^[0-9a-f]{64}$/);
    const holding = Object.keys(localStorage).filter((key) =>
      localStorage.getItem(key)?.includes(id),
    );
    expect(holding).toEqual(["create-flow-guest-finish"]);
  });

  it("stays while the draft does", () => {
    expect(guestFinishId()).toBe(guestFinishId());
  });

  it("changes when the draft is cleared or replaced", () => {
    const first = guestFinishId();
    clearAnonymousCreateFlowStorage();
    const second = guestFinishId();
    expect(second).not.toBe(first);

    seedContinuedDraftLocalStorage({ title: "Another community" });
    expect(guestFinishId()).not.toBe(second);
  });

  it("holds in a browser that stores nothing", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const first = guestFinishId();
    expect(guestFinishId()).toBe(first);
    clearAnonymousCreateFlowStorage();
    expect(guestFinishId()).not.toBe(first);
  });
});
