import { afterEach, describe, expect, it, vi } from "vitest";
import { guestFinishId } from "../../app/(app)/create/utils/guestFinishId";
import { clearAnonymousCreateFlowStorage } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { seedContinuedDraftLocalStorage } from "../../app/(app)/create/utils/seedContinuedDraftLocalStorage";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("guestFinishId", () => {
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
