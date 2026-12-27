import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let pressGuestFinish: typeof import("../../app/(app)/create/utils/guestFinishId").pressGuestFinish;
let clearAnonymousCreateFlowStorage: typeof import("../../app/(app)/create/utils/anonymousDraftStorage").clearAnonymousCreateFlowStorage;
let seedContinuedDraftLocalStorage: typeof import("../../app/(app)/create/utils/seedContinuedDraftLocalStorage").seedContinuedDraftLocalStorage;

const KEY = "create-flow-guest-finish";
const NOON = Date.UTC(2027, 3, 25, 12);
const TEN_YEARS = 10 * 365 * 24 * 60 * 60 * 1000;

const clock = (time: number) => vi.spyOn(Date, "now").mockReturnValue(time);

/** Finish in a tab with its own memory and the same storage. */
async function openTab() {
  vi.resetModules();
  const tab = await import("../../app/(app)/create/utils/guestFinishId");
  return tab.pressGuestFinish;
}

/** What the browser does when its storage is full or switched off. */
const refuse = (method: "getItem" | "setItem") =>
  vi.spyOn(Storage.prototype, method).mockImplementation(() => {
    throw new Error("blocked");
  });

// What a browser cannot store stays in the modules, so each test loads new ones.
beforeEach(async () => {
  pressGuestFinish = await openTab();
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

  it("keeps the id and dates every press later than the last", () => {
    clock(NOON);
    const { finishId } = pressGuestFinish();
    expect(pressGuestFinish()).toEqual({ finishId, finishPressedAt: NOON + 1 });
    clock(NOON + 5_000);
    expect(pressGuestFinish()).toEqual({
      finishId,
      finishPressedAt: NOON + 5_000,
    });
  });

  it("still rises when the clock was far ahead and is set back", () => {
    clock(NOON + TEN_YEARS);
    const { finishId } = pressGuestFinish();
    clock(NOON);
    expect(pressGuestFinish()).toEqual({
      finishId,
      finishPressedAt: NOON + TEN_YEARS + 1,
    });
  });

  it("starts anew when the draft is cleared or replaced", () => {
    clock(NOON + TEN_YEARS);
    const first = pressGuestFinish();
    clock(NOON);
    clearAnonymousCreateFlowStorage();
    const second = pressGuestFinish();
    expect(second.finishId).not.toBe(first.finishId);
    expect(second.finishPressedAt).toBe(NOON);

    seedContinuedDraftLocalStorage({ title: "Another community" });
    const third = pressGuestFinish();
    expect(third.finishId).not.toBe(second.finishId);
    expect(third.finishPressedAt).toBe(NOON);
  });

  it("goes on from the last press of any tab", async () => {
    clock(NOON);
    const { finishId } = pressGuestFinish();
    const otherTab = await openTab();
    expect(otherTab()).toEqual({ finishId, finishPressedAt: NOON + 1 });
    expect(pressGuestFinish()).toEqual({ finishId, finishPressedAt: NOON + 2 });
  });

  it("dates a press later than one another tab could not store", async () => {
    clock(NOON);
    const { finishId } = pressGuestFinish();
    refuse("setItem");
    clock(NOON + 1_000);
    const unseen = pressGuestFinish();
    const otherTab = await openTab();
    clock(NOON + 2_000);
    const later = otherTab();
    expect([unseen.finishId, later.finishId]).toEqual([finishId, finishId]);
    expect(later.finishPressedAt).toBeGreaterThan(unseen.finishPressedAt);
  });

  it("holds in a browser that stores nothing", () => {
    clock(NOON);
    refuse("setItem");
    refuse("getItem");
    const { finishId } = pressGuestFinish();
    expect(pressGuestFinish()).toEqual({ finishId, finishPressedAt: NOON + 1 });
    clearAnonymousCreateFlowStorage();
    expect(pressGuestFinish().finishId).not.toBe(finishId);
  });

  it("goes on from the last press while storage is full and after", () => {
    clock(NOON);
    const { finishId } = pressGuestFinish();
    const full = refuse("setItem");
    expect(pressGuestFinish()).toEqual({ finishId, finishPressedAt: NOON + 1 });
    expect(pressGuestFinish()).toEqual({ finishId, finishPressedAt: NOON + 2 });
    full.mockRestore();
    expect(pressGuestFinish()).toEqual({ finishId, finishPressedAt: NOON + 3 });
    expect(JSON.parse(localStorage.getItem(KEY)!)).toMatchObject({
      pressedAt: NOON + 3,
    });
  });

  it("keeps one id for a new draft while storage still holds the last one", () => {
    pressGuestFinish();
    clearAnonymousCreateFlowStorage();
    refuse("setItem");
    const { finishId } = pressGuestFinish();
    expect(pressGuestFinish().finishId).toBe(finishId);
  });
});
