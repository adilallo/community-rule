import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  CREATE_FLOW_ANONYMOUS_REV_KEY,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { fakeLocks } from "../utils/fakeLocks";

const fetchMock = vi.fn();
const DRAFT: CreateFlowState = { title: "Fern Street" };

const store = (draft: CreateFlowState) =>
  localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));
const stored = (): CreateFlowState =>
  JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}");

/** Each tab has the module once, and they share the storage and the locks. */
async function openTab() {
  vi.resetModules();
  return import("../../app/(app)/create/utils/countStartedRule");
}

describe("countStartedRule", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    fetchMock
      .mockReset()
      .mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const stubLocks = (locks: Partial<LockManager> | undefined) =>
    vi.stubGlobal(
      "navigator",
      Object.create(navigator, { locks: { value: locks } }),
    );

  describe.each([
    ["with Web Locks", () => stubLocks(fakeLocks())],
    ["without Web Locks", () => stubLocks(undefined)],
  ])("%s", (_name, prepare) => {
    beforeEach(prepare);

    it("marks the stored draft, then sends an empty request without cookies", async () => {
      store(DRAFT);
      localStorage.setItem(CREATE_FLOW_ANONYMOUS_REV_KEY, "5");
      fetchMock.mockImplementation(async () => {
        expect(stored()).toEqual({ ...DRAFT, startCounted: true });
        return new Response(null, { status: 204 });
      });
      const { countStartedRule } = await openTab();
      expect(await countStartedRule()).toBe(true);
      expect(fetchMock.mock.calls).toEqual([
        [
          "/api/create-flow/started",
          {
            method: "POST",
            credentials: "omit",
            referrerPolicy: "no-referrer",
            keepalive: true,
            priority: "low",
          },
        ],
      ]);
      // A higher one would make other tabs take the draft in again.
      expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_REV_KEY)).toBe("5");
    });

    it("sends nothing for a draft that carries the mark", async () => {
      store({ ...DRAFT, startCounted: true });
      const { countStartedRule } = await openTab();
      expect(await countStartedRule()).toBe(true);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it.each<[string, CreateFlowState]>([
      ["no answer", { currentStep: "community-name" }],
      ["a finished Rule", { ...DRAFT, editingPublishedRuleId: "rule-1" }],
    ])("does nothing for %s", async (_what, draft) => {
      store(draft);
      const { countStartedRule } = await openTab();
      expect(await countStartedRule()).toBe(false);
      expect(stored()).toEqual(draft);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it.each([0, 100, 5000])(
      "counts once when a second tab asks %i ms later",
      async (wait) => {
        const first = await openTab();
        const second = await openTab();
        store(DRAFT);
        const asked = first.countStartedRule();
        if (wait > 0) await vi.advanceTimersByTimeAsync(wait);
        const askedToo = second.countStartedRule();
        await vi.advanceTimersByTimeAsync(2000);
        expect(await asked).toBe(true);
        expect(await askedToo).toBe(true);
        expect(fetchMock).toHaveBeenCalledTimes(1);
      },
    );

    it("a refused or lost request is not sent again", async () => {
      const { countStartedRule } = await openTab();
      for (const lost of [
        () => Promise.resolve(new Response(null, { status: 429 })),
        () => Promise.reject(new TypeError("offline")),
      ]) {
        fetchMock.mockReset().mockImplementation(lost);
        store(DRAFT);
        expect(await countStartedRule()).toBe(true);
        await vi.advanceTimersByTimeAsync(2000);
        expect(await countStartedRule()).toBe(true);
        expect(fetchMock).toHaveBeenCalledTimes(1);
      }
    });

    it("counts the next Rule in the same browser", async () => {
      const { countStartedRule } = await openTab();
      store(DRAFT);
      await countStartedRule();
      localStorage.removeItem(CREATE_FLOW_ANONYMOUS_KEY);
      await vi.advanceTimersByTimeAsync(2000);
      store({ title: "Mill Lane" });
      await countStartedRule();
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("sends nothing where the mark cannot be stored", async () => {
      store(DRAFT);
      const { countStartedRule } = await openTab();
      vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new DOMException("full", "QuotaExceededError");
      });
      expect(await countStartedRule()).toBe(false);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("sends nothing where the storage drops the mark", async () => {
      store(DRAFT);
      const { countStartedRule } = await openTab();
      vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {});
      expect(await countStartedRule()).toBe(false);
      expect(fetchMock).not.toHaveBeenCalled();
    });
  });

  it("a tab that wrote over the first one's mark in the same moment gives it back", async () => {
    stubLocks(fakeLocks());
    const first = await openTab();
    const second = await openTab();
    store(DRAFT);
    const asked = first.countStartedRule();
    await vi.advanceTimersByTimeAsync(0);
    expect(await asked).toBe(true);
    store({ title: "Mill Lane" });
    const askedToo = second.countStartedRule();
    await vi.advanceTimersByTimeAsync(2000);
    expect(await askedToo).toBe(true);
    expect(stored()).toEqual({ title: "Mill Lane", startCounted: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("sends nothing when the browser refuses the lock", async () => {
    stubLocks({
      request: () => Promise.reject(new DOMException("no", "SecurityError")),
    } as unknown as LockManager);
    store(DRAFT);
    const { countStartedRule } = await openTab();
    expect(await countStartedRule()).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
