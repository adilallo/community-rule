import { beforeEach, describe, expect, it, vi } from "vitest";

const clearPendingCommunityAvatarFile = vi.fn();
const forgetFlushedCommunityAvatarUrl = vi.fn();

vi.mock("../../lib/create/pendingCommunityAvatarUpload", () => ({
  clearPendingCommunityAvatarFile: () => clearPendingCommunityAvatarFile(),
}));

vi.mock("../../lib/create/flushPendingCommunityAvatar", () => ({
  forgetFlushedCommunityAvatarUrl: () => forgetFlushedCommunityAvatarUrl(),
}));

import {
  CREATE_FLOW_ANONYMOUS_KEY,
  CREATE_FLOW_ANONYMOUS_REV_KEY,
  CREATE_FLOW_TRANSFER_PENDING_KEY,
  clearAnonymousCreateFlowStorage,
  clearTransferPendingFlag,
  isPendingTransfer,
  readAnonymousCreateFlowStateUntracked,
  resetAnonymousDraftWriteTracking,
  setTransferPendingFlag,
  writeAnonymousCreateFlowState,
} from "../../app/(app)/create/utils/anonymousDraftStorage";

describe("clearAnonymousCreateFlowStorage", () => {
  beforeEach(() => {
    localStorage.clear();
    clearPendingCommunityAvatarFile.mockReset();
    forgetFlushedCommunityAvatarUrl.mockReset();
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, "{\"title\":\"Garden\"}");
    localStorage.setItem(CREATE_FLOW_TRANSFER_PENDING_KEY, "1");
  });

  it("removes the draft and the staged logo", () => {
    clearAnonymousCreateFlowStorage();
    expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBeNull();
    expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_REV_KEY)).toBeNull();
    expect(localStorage.getItem(CREATE_FLOW_TRANSFER_PENDING_KEY)).toBeNull();
    expect(clearPendingCommunityAvatarFile).toHaveBeenCalledTimes(1);
    expect(forgetFlushedCommunityAvatarUrl).toHaveBeenCalledTimes(1);
  });

  it("names the next draft only after the old logo is asked for", () => {
    clearAnonymousCreateFlowStorage();
    expect(
      clearPendingCommunityAvatarFile.mock.invocationCallOrder[0],
    ).toBeLessThan(forgetFlushedCommunityAvatarUrl.mock.invocationCallOrder[0]);
  });

  it("keeps the staged logo when a transfer upload still needs to retry", () => {
    clearAnonymousCreateFlowStorage({ preservePendingAvatar: true });
    expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBeNull();
    expect(clearPendingCommunityAvatarFile).not.toHaveBeenCalled();
    expect(forgetFlushedCommunityAvatarUrl).not.toHaveBeenCalled();
  });
});

describe("writeAnonymousCreateFlowState", () => {
  beforeEach(() => {
    localStorage.clear();
    resetAnonymousDraftWriteTracking();
  });

  it("does not write a step-and-fill remnant over a saved draft", () => {
    expect(
      writeAnonymousCreateFlowState({
        title: "Garden",
        selectedCoreValueIds: ["solidarity"],
        selectedCommunicationMethodIds: ["signal"],
      }).ok,
    ).toBe(true);

    const result = writeAnonymousCreateFlowState({
      currentStep: "final-review",
      previewSurfaceColor: "hsl(12, 50%, 80%)",
    });

    expect(result).toEqual({ ok: false, reason: "emptier" });
    expect(
      JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toEqual({
      title: "Garden",
      selectedCoreValueIds: ["solidarity"],
      selectedCommunicationMethodIds: ["signal"],
    });
  });

  it("does not let a stale tab overwrite a newer draft", () => {
    writeAnonymousCreateFlowState({
      title: "Tab A",
      selectedCoreValueIds: ["solidarity"],
    });
    const rev = Number.parseInt(
      localStorage.getItem(CREATE_FLOW_ANONYMOUS_REV_KEY) ?? "0",
      10,
    );
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({
        title: "Tab B",
        selectedCoreValueIds: ["accountability"],
      }),
    );
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_REV_KEY, String(rev + 1));

    const result = writeAnonymousCreateFlowState({
      title: "Tab A",
      selectedCoreValueIds: ["solidarity"],
    });

    expect(result).toEqual({ ok: false, reason: "stale" });
    expect(
      JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toEqual({
      title: "Tab B",
      selectedCoreValueIds: ["accountability"],
    });

    expect(
      writeAnonymousCreateFlowState({
        title: "Tab A",
        selectedCoreValueIds: ["solidarity"],
      }),
    ).toEqual({ ok: false, reason: "stale" });
  });

  it("does not treat an untracked peek as having seen a newer rev", () => {
    writeAnonymousCreateFlowState({
      title: "Tab A",
      selectedCoreValueIds: ["solidarity"],
    });
    const rev = Number.parseInt(
      localStorage.getItem(CREATE_FLOW_ANONYMOUS_REV_KEY) ?? "0",
      10,
    );
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({
        title: "Tab B",
        selectedCoreValueIds: ["accountability"],
      }),
    );
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_REV_KEY, String(rev + 1));

    expect(readAnonymousCreateFlowStateUntracked().title).toBe("Tab B");

    const result = writeAnonymousCreateFlowState({
      title: "Tab A",
      selectedCoreValueIds: ["solidarity"],
    });

    expect(result).toEqual({ ok: false, reason: "stale" });
    expect(
      JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toEqual({
      title: "Tab B",
      selectedCoreValueIds: ["accountability"],
    });
  });

  it("stores a new preview fill without bumping rev when progress matches", () => {
    expect(
      writeAnonymousCreateFlowState({
        title: "Garden",
        selectedCoreValueIds: ["solidarity"],
      }).ok,
    ).toBe(true);
    const rev = localStorage.getItem(CREATE_FLOW_ANONYMOUS_REV_KEY);

    expect(
      writeAnonymousCreateFlowState({
        title: "Garden",
        selectedCoreValueIds: ["solidarity"],
        previewSurfaceColor: "hsl(12, 50%, 80%)",
      }),
    ).toEqual({ ok: true });

    expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_REV_KEY)).toBe(rev);
    expect(
      JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toEqual({
      title: "Garden",
      selectedCoreValueIds: ["solidarity"],
      previewSurfaceColor: "hsl(12, 50%, 80%)",
    });
  });

  it("stores which save and which finish the same answers belong to", () => {
    writeAnonymousCreateFlowState({ title: "Garden", lastFinish: "v1" });
    const rev = localStorage.getItem(CREATE_FLOW_ANONYMOUS_REV_KEY);
    const serverDraftRevision = "2026-01-02T00:00:00.000Z";
    writeAnonymousCreateFlowState({
      title: "Garden",
      serverDraftRevision,
      lastFinish: "v2",
    });

    expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_REV_KEY)).toBe(rev);
    expect(
      JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toEqual({ title: "Garden", serverDraftRevision, lastFinish: "v2" });
  });

  it("skips a write when the draft already matches storage", () => {
    expect(
      writeAnonymousCreateFlowState({
        title: "Garden",
        selectedCoreValueIds: ["solidarity"],
      }).ok,
    ).toBe(true);
    const rev = localStorage.getItem(CREATE_FLOW_ANONYMOUS_REV_KEY);
    const snapshot = localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY);

    expect(
      writeAnonymousCreateFlowState({
        title: "Garden",
        selectedCoreValueIds: ["solidarity"],
        currentStep: "core-values",
      }),
    ).toEqual({ ok: true });
    expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_REV_KEY)).toBe(rev);
    expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBe(snapshot);
  });
});

describe("isPendingTransfer", () => {
  beforeEach(() => localStorage.clear());

  it("knows only the request this browser made last", () => {
    expect(isPendingTransfer("save-1")).toBe(false);
    setTransferPendingFlag("save-1");
    expect(isPendingTransfer("save-1")).toBe(true);
    expect(isPendingTransfer("save-2")).toBe(false);
    expect(isPendingTransfer(null)).toBe(false);
    setTransferPendingFlag("save-2");
    expect(isPendingTransfer("save-1")).toBe(false);
  });

  it("never matches a flag from before requests had an id", () => {
    localStorage.setItem(CREATE_FLOW_TRANSFER_PENDING_KEY, "1");
    expect(isPendingTransfer("save-1")).toBe(false);
    expect(isPendingTransfer("1")).toBe(false);
    expect(isPendingTransfer(null)).toBe(false);
  });
});

describe("clearTransferPendingFlag", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, "{\"title\":\"Garden\"}");
    localStorage.setItem(CREATE_FLOW_TRANSFER_PENDING_KEY, "1");
  });

  it("removes the flag and leaves the stored draft", () => {
    clearTransferPendingFlag();
    expect(localStorage.getItem(CREATE_FLOW_TRANSFER_PENDING_KEY)).toBeNull();
    expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBe(
      "{\"title\":\"Garden\"}",
    );
  });
});
