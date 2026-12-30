import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  FRESH_ENTRY_PENDING_KEY,
  TEMPLATE_APPLY_LATCH_KEY,
  clearTemplateApplyLatch,
  hasFreshEntryPending,
  hasTemplateApplyLatch,
  latchTemplateApply,
  prepareFreshCreateFlowEntry,
  prepareFreshCreateFlowEntrySync,
} from "../../app/(app)/create/utils/prepareFreshCreateFlowEntry";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";

const deleteServerDraft = vi.fn();
const isBackendSyncEnabled = vi.fn();

vi.mock("../../lib/create/api", () => ({
  deleteServerDraft: (...args: unknown[]) => deleteServerDraft(...args),
}));

vi.mock("../../lib/create/backendSyncEnabled", () => ({
  isBackendSyncEnabled: () => isBackendSyncEnabled(),
}));

describe("prepareFreshCreateFlowEntrySync", () => {
  beforeEach(() => {
    deleteServerDraft.mockReset();
    deleteServerDraft.mockResolvedValue(undefined);
    isBackendSyncEnabled.mockReturnValue(true);
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("clears local draft storage for guests without calling deleteServerDraft", () => {
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({ title: "Stale" }),
    );

    prepareFreshCreateFlowEntrySync();

    expect(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBeNull();
    expect(deleteServerDraft).not.toHaveBeenCalled();
    expect(hasFreshEntryPending()).toBe(false);
  });

  it("deletes the account's draft in the version the person was asked about", async () => {
    prepareFreshCreateFlowEntrySync({
      accountDraft: { serverDraftRevision: "2026-12-01T00:00:00.000Z" },
      userId: "user-1",
    });

    expect(deleteServerDraft).toHaveBeenCalledTimes(1);
    expect(deleteServerDraft).toHaveBeenCalledWith(
      "2026-12-01T00:00:00.000Z",
      "user-1",
    );
    expect(window.sessionStorage.getItem(FRESH_ENTRY_PENDING_KEY)).toBe("1");

    await vi.waitFor(() => {
      expect(hasFreshEntryPending()).toBe(false);
    });
  });

  it("skips server draft delete when backend sync is disabled", () => {
    isBackendSyncEnabled.mockReturnValue(false);

    prepareFreshCreateFlowEntrySync({ accountDraft: {} });

    expect(deleteServerDraft).not.toHaveBeenCalled();
    expect(hasFreshEntryPending()).toBe(false);
  });
});

describe("template apply latch", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  afterEach(() => {
    window.sessionStorage.clear();
  });

  it("sets, reads, and clears the session flag", () => {
    expect(hasTemplateApplyLatch()).toBe(false);
    latchTemplateApply();
    expect(window.sessionStorage.getItem(TEMPLATE_APPLY_LATCH_KEY)).toBe("1");
    expect(hasTemplateApplyLatch()).toBe(true);
    clearTemplateApplyLatch();
    expect(hasTemplateApplyLatch()).toBe(false);
  });
});

describe("prepareFreshCreateFlowEntry", () => {
  beforeEach(() => {
    deleteServerDraft.mockReset();
    deleteServerDraft.mockResolvedValue(undefined);
    isBackendSyncEnabled.mockReturnValue(true);
    window.sessionStorage.clear();
  });

  afterEach(() => {
    window.sessionStorage.clear();
  });

  it("awaits deleteServerDraft only when the account has a draft", async () => {
    await prepareFreshCreateFlowEntry();
    expect(deleteServerDraft).not.toHaveBeenCalled();

    await prepareFreshCreateFlowEntry({ accountDraft: {} });
    expect(deleteServerDraft).toHaveBeenCalledTimes(1);
    expect(hasFreshEntryPending()).toBe(false);
  });
});
