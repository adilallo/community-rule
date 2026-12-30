import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCreateFlowSession } from "../../../app/(app)/create/hooks/useCreateFlowSession";
import { fetchAuthSession } from "../../../lib/create/api";
import {
  DRAFT_KEY,
  draftStorage,
  ownCopy,
  rememberLastAccount,
  resetDraftAccount,
} from "../../../lib/create/draftAccount";

vi.mock("../../../lib/create/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../lib/create/api")>()),
  fetchAuthSession: vi.fn(),
}));

const ana = { id: "account-ana", email: "ana@example.org" };
const ben = { id: "account-ben", email: "ben@example.org" };

const answer = (user: typeof ana | null) =>
  vi.mocked(fetchAuthSession).mockResolvedValue({ user });
const fail = () =>
  vi.mocked(fetchAuthSession).mockResolvedValue({ user: null, failed: true });

function storeDraftOf(user: typeof ana) {
  rememberLastAccount(user);
  localStorage.setItem(
    DRAFT_KEY + ownCopy(user.id),
    JSON.stringify({ title: "Garden" }),
  );
}

beforeEach(() => {
  vi.mocked(fetchAuthSession).mockReset();
  localStorage.clear();
  resetDraftAccount();
  window.history.replaceState(null, "", "/create/community-name");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.documentElement.style.visibility = "";
  localStorage.clear();
  resetDraftAccount();
  window.history.replaceState(null, "", "/");
});

describe("a session that cannot be read", () => {
  it("is asked for again while an account's draft waits", async () => {
    vi.useFakeTimers();
    storeDraftOf(ana);
    fail();
    const { result } = renderHook(() => useCreateFlowSession());
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(result.current).toMatchObject({
      sessionUser: undefined,
      isAskingAgain: true,
    });
    expect(draftStorage.getItem(DRAFT_KEY)).toBeNull();

    answer(ana);
    await act(() => vi.advanceTimersByTimeAsync(3_000));
    expect(result.current).toMatchObject({
      sessionUser: ana,
      isAskingAgain: false,
    });
    expect(draftStorage.getItem(DRAFT_KEY)).toContain("Garden");
  });

  it("counts as nobody where no account has a draft", async () => {
    fail();
    const { result } = renderHook(() => useCreateFlowSession());
    await waitFor(() => expect(result.current.sessionUser).toBeNull());
    expect(result.current.isAskingAgain).toBe(false);
  });

  it("is not asked for once the page is left", async () => {
    vi.useFakeTimers();
    storeDraftOf(ana);
    fail();
    const { unmount } = renderHook(() => useCreateFlowSession());
    await act(() => vi.advanceTimersByTimeAsync(0));
    unmount();
    await vi.advanceTimersByTimeAsync(10_000);
    expect(fetchAuthSession).toHaveBeenCalledTimes(1);
  });
});

describe("a page the back button brings back as it was", () => {
  const reload = vi.fn();
  const page = document.documentElement;
  const turn = (type: "pagehide" | "pageshow", persisted = true) =>
    act(async () => {
      window.dispatchEvent(new PageTransitionEvent(type, { persisted }));
    });

  async function leaveAnasPage() {
    storeDraftOf(ana);
    answer(ana);
    const { result } = renderHook(() => useCreateFlowSession());
    await waitFor(() => expect(result.current.sessionUser).toEqual(ana));
    vi.stubGlobal("location", { reload, pathname: "/create/community-name" });
    await turn("pagehide");
    expect(page.style.visibility).toBe("hidden");
  }

  beforeEach(() => reload.mockReset());

  it("shows again for the same account", async () => {
    await leaveAnasPage();
    await turn("pageshow");
    expect(page.style.visibility).toBe("");
    expect(reload).not.toHaveBeenCalled();
  });

  it.each([
    ["another account", ben],
    ["nobody", null],
  ])("loads anew for %s", async (_who, user) => {
    await leaveAnasPage();
    answer(user);
    await turn("pageshow");
    expect(reload).toHaveBeenCalledTimes(1);
    expect(page.style.visibility).toBe("hidden");
  });

  it("goes by what this browser knows when the session cannot be read", async () => {
    await leaveAnasPage();
    fail();
    await turn("pageshow");
    expect(page.style.visibility).toBe("");

    await turn("pagehide");
    rememberLastAccount(ben);
    await turn("pageshow");
    expect(reload).toHaveBeenCalledTimes(1);
    expect(page.style.visibility).toBe("hidden");
  });

  it("is left alone when it was loaded as usual", async () => {
    storeDraftOf(ana);
    answer(ana);
    renderHook(() => useCreateFlowSession());
    await turn("pagehide", false);
    await turn("pageshow", false);
    expect(page.style.visibility).toBe("");
    expect(fetchAuthSession).toHaveBeenCalledTimes(1);
  });
});
