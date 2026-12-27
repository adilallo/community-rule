import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let pressGuestFinish: typeof import("../../app/(app)/create/utils/guestFinishId").pressGuestFinish;
let clearAnonymousCreateFlowStorage: typeof import("../../app/(app)/create/utils/anonymousDraftStorage").clearAnonymousCreateFlowStorage;
let seedContinuedDraftLocalStorage: typeof import("../../app/(app)/create/utils/seedContinuedDraftLocalStorage").seedContinuedDraftLocalStorage;

const KEY = "create-flow-guest-finish";

/** What the browser does when its storage is full or switched off. */
const refuse = (method: "getItem" | "setItem") =>
  vi.spyOn(Storage.prototype, method).mockImplementation(() => {
    throw new Error("blocked");
  });

// What a browser cannot store stays in the modules, so each test loads new ones.
beforeEach(async () => {
  vi.resetModules();
  ({ pressGuestFinish } =
    await import("../../app/(app)/create/utils/guestFinishId"));
  ({ clearAnonymousCreateFlowStorage } =
    await import("../../app/(app)/create/utils/anonymousDraftStorage"));
  ({ seedContinuedDraftLocalStorage } =
    await import("../../app/(app)/create/utils/seedContinuedDraftLocalStorage"));
});

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("pressGuestFinish", () => {
  it("is 256 random bits, kept apart from the draft a login link carries", () => {
    const { finishId } = pressGuestFinish();
    expect(finishId).toMatch(/^[0-9a-f]{64}$/);
    const holding = Object.keys(localStorage).filter((key) =>
      localStorage.getItem(key)?.includes(finishId),
    );
    expect(holding).toEqual([KEY]);
  });

  it("keeps the id and raises the number while the draft stays", () => {
    const { finishId } = pressGuestFinish();
    expect(pressGuestFinish()).toEqual({ finishId, finishPress: 2 });
    expect(pressGuestFinish()).toEqual({ finishId, finishPress: 3 });
  });

  it("starts anew when the draft is cleared or replaced", () => {
    const first = pressGuestFinish();
    pressGuestFinish();
    clearAnonymousCreateFlowStorage();
    const second = pressGuestFinish();
    expect(second.finishId).not.toBe(first.finishId);
    expect(second.finishPress).toBe(1);

    seedContinuedDraftLocalStorage({ title: "Another community" });
    const third = pressGuestFinish();
    expect(third.finishId).not.toBe(second.finishId);
    expect(third.finishPress).toBe(1);
  });

  it("goes on from the last press of any tab", async () => {
    const { finishId } = pressGuestFinish();
    vi.resetModules();
    const otherTab = await import("../../app/(app)/create/utils/guestFinishId");
    expect(otherTab.pressGuestFinish()).toEqual({ finishId, finishPress: 2 });
    expect(pressGuestFinish()).toEqual({ finishId, finishPress: 3 });
  });

  it("holds in a browser that stores nothing", () => {
    refuse("setItem");
    refuse("getItem");
    const { finishId } = pressGuestFinish();
    expect(pressGuestFinish()).toEqual({ finishId, finishPress: 2 });
    clearAnonymousCreateFlowStorage();
    const next = pressGuestFinish();
    expect(next.finishId).not.toBe(finishId);
    expect(next.finishPress).toBe(1);
  });

  it("goes on from the stored press once storage is full", () => {
    const { finishId } = pressGuestFinish();
    const full = refuse("setItem");
    expect(pressGuestFinish()).toEqual({ finishId, finishPress: 2 });
    expect(pressGuestFinish()).toEqual({ finishId, finishPress: 3 });
    full.mockRestore();
    expect(pressGuestFinish()).toEqual({ finishId, finishPress: 4 });
    expect(JSON.parse(localStorage.getItem(KEY)!)).toMatchObject({ press: 4 });
  });

  it("keeps one id for a new draft while storage still holds the last one", () => {
    pressGuestFinish();
    clearAnonymousCreateFlowStorage();
    refuse("setItem");
    const { finishId } = pressGuestFinish();
    expect(pressGuestFinish()).toEqual({ finishId, finishPress: 2 });
  });
});
