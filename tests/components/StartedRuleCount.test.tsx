import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useCreateFlow } from "../../app/(app)/create/context/CreateFlowContext";
import type {
  CreateFlowContextValue,
  CreateFlowState,
} from "../../app/(app)/create/types";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  CREATE_FLOW_ANONYMOUS_REV_KEY,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import { clearCreateFlowPersistedDrafts } from "../../app/(app)/create/utils/clearCreateFlowPersistedDrafts";
import {
  clearAccountDraftUnread,
  markAccountDraftUnread,
} from "../../app/(app)/create/utils/unreadAccountDraft";
import {
  forgetLastAccount,
  ownCopy,
  pinDraftCopy,
  rememberLastAccount,
  resetDraftAccount,
} from "../../lib/create/draftAccount";
import {
  act,
  forgetStoredDraft,
  renderWithStoredDraft,
} from "../utils/test-utils";

const fetchMock = vi.fn();
const DRAFT: CreateFlowState = { title: "Fern Street" };

let flow: CreateFlowContextValue;
function Probe() {
  // eslint-disable-next-line react-hooks/globals, react-compiler/react-compiler -- the test acts as the page
  flow = useCreateFlow();
  return null;
}

async function openPage() {
  const view = renderWithStoredDraft(<Probe />);
  await act(async () => {});
  return view;
}
const answer = (updates: Partial<CreateFlowState>) =>
  act(async () => flow.updateState(updates));

const stored = (copy = ""): CreateFlowState =>
  JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY + copy) ?? "{}");

/** As another tab writes it, after everything this one has seen. */
let rev = Date.now();
function store(draft: CreateFlowState) {
  rev += 60_000;
  localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));
  localStorage.setItem(CREATE_FLOW_ANONYMOUS_REV_KEY, String(rev));
}
const hear = () =>
  act(async () => {
    for (const key of [
      CREATE_FLOW_ANONYMOUS_KEY,
      CREATE_FLOW_ANONYMOUS_REV_KEY,
    ]) {
      window.dispatchEvent(new StorageEvent("storage", { key }));
    }
  });

const sent = () =>
  fetchMock.mock.calls.filter(([url]) => url === "/api/create-flow/started")
    .length;

describe("a Rule is counted once, at the first answer", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    resetDraftAccount();
    fetchMock
      .mockReset()
      .mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    forgetStoredDraft();
    resetDraftAccount();
    vi.unstubAllGlobals();
  });

  it("counts the first letter and no answer after it", async () => {
    await openPage();
    await answer({ currentStep: "community-name" });
    expect(sent()).toBe(0);
    await answer({ title: "F" });
    expect(sent()).toBe(1);
    expect(flow.state.startCounted).toBe(true);
    await answer({ title: "Fe" });
    await answer({ title: "" });
    await answer({ title: "Fern", selectedScaleIds: ["local"] });
    expect(sent()).toBe(1);
    expect(stored()).toMatchObject({ title: "Fern", startCounted: true });
  });

  it("counts once when letters follow each other without a pause", async () => {
    await openPage();
    await act(async () => {
      for (const title of ["F", "Fe", "Fer"]) flow.updateState({ title });
    });
    await act(async () => {
      flow.updateState({ title: "Fern" });
      await Promise.resolve();
      flow.updateState({ title: "Fern S" });
    });
    expect(sent()).toBe(1);
    expect(stored()).toMatchObject({ title: "Fern S", startCounted: true });
  });

  it("does not count after a reload", async () => {
    const { unmount } = await openPage();
    await answer(DRAFT);
    unmount();
    await openPage();
    expect(flow.state).toMatchObject({ ...DRAFT, startCounted: true });
    await answer({ title: "Fern Street Garden" });
    expect(sent()).toBe(1);
  });

  it.each<[string, CreateFlowState, Partial<CreateFlowState>]>([
    ["a draft from before the count", DRAFT, { title: "Fern Lane" }],
    [
      "a finished Rule being changed",
      { ...DRAFT, editingPublishedRuleId: "rule-1" },
      { title: "Fern Lane" },
    ],
    [
      "a template before an answer about the community",
      {
        pendingTemplateAction: { slug: "consensus", mode: "customize" },
        selectedCoreValueIds: ["solidarity"],
      },
      { selectedCoreValueIds: ["solidarity", "ecology"] },
    ],
  ])("does not count %s", async (_what, draft, change) => {
    store(draft);
    await openPage();
    await answer(change);
    expect(stored()).toMatchObject(change);
    expect(sent()).toBe(0);
  });

  it("counts a template at the first answer about the community", async () => {
    store({
      pendingTemplateAction: { slug: "consensus", mode: "customize" },
      selectedCoreValueIds: ["solidarity"],
    });
    await openPage();
    await answer({ title: "F" });
    expect(sent()).toBe(1);
  });

  it.each([true, false])(
    "does not count what another tab has counted (told of it: %s)",
    async (isTold) => {
      await openPage();
      store({ ...DRAFT, startCounted: true });
      if (isTold) await hear();
      await answer({ communityContext: "We mend bikes." });
      await answer({ communityContext: "We mend all bikes." });
      expect(sent()).toBe(0);
      expect(stored()).toMatchObject({ ...DRAFT, startCounted: true });
    },
  );

  it("waits for the account's draft and counts only where there is none", async () => {
    await openPage();
    markAccountDraftUnread("user-1");
    let isRead = () => {};
    await act(async () => {
      isRead = flow.waitForAccountDraft();
    });
    await answer(DRAFT);
    expect(sent()).toBe(0);
    await act(async () => {
      clearAccountDraftUnread();
      isRead();
    });
    expect(sent()).toBe(1);
    expect(stored()).toEqual({ ...DRAFT, startCounted: true });
  });

  it("does not count answers that join the account's draft", async () => {
    await openPage();
    markAccountDraftUnread("user-1");
    await answer({ communityContext: "We mend bikes." });
    await act(async () => {
      clearAccountDraftUnread();
      flow.replaceState((prev) => ({ ...DRAFT, ...prev, startCounted: true }));
    });
    expect(sent()).toBe(0);
    expect(stored()).toMatchObject({ ...DRAFT, startCounted: true });
  });

  describe("the next Rule counts again", () => {
    it("after Finish, and after Save and exit", async () => {
      await openPage();
      await answer(DRAFT);
      // Both end in this, on the page itself.
      await act(async () => flow.clearState());
      expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBeNull();
      await answer({ currentStep: "community-name" });
      expect(sent()).toBe(1);
      await answer({ title: "M" });
      expect(sent()).toBe(2);
    });

    it("after the draft is deleted on another page", async () => {
      const { unmount } = await openPage();
      await answer(DRAFT);
      unmount();
      clearCreateFlowPersistedDrafts();
      await openPage();
      await answer({ title: "M" });
      expect(sent()).toBe(2);
    });

    it("after Log out, with the account's draft still in this browser", async () => {
      rememberLastAccount({ id: "user-1", email: "ada@example.com" });
      pinDraftCopy("user-1", "create", ownCopy("user-1"));
      const { unmount } = await openPage();
      await answer(DRAFT);
      expect(stored(ownCopy("user-1")).startCounted).toBe(true);
      unmount();
      forgetLastAccount();
      resetDraftAccount();
      pinDraftCopy(null, "create");
      await openPage();
      expect(flow.state).toEqual({});
      await answer({ title: "M" });
      expect(sent()).toBe(2);
      expect(stored()).toEqual({ title: "M", startCounted: true });
      clearCreateFlowPersistedDrafts();
    });
  });

  it("keeps typing and saving when the request is lost or the storage is full", async () => {
    fetchMock.mockRejectedValue(new TypeError("offline"));
    await openPage();
    await answer({ title: "F" });
    await answer({ title: "Fe" });
    expect(sent()).toBe(1);
    expect(stored().title).toBe("Fe");

    await act(async () => flow.clearState());
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    await answer({ title: "M" });
    expect(flow.state.title).toBe("M");
    expect(sent()).toBe(1);
  });
});
