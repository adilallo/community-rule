import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
  areInvitesPending,
  clearAnonymousCreateFlowStorage,
  clearTransferPendingFlag,
  isPendingTransfer,
  markStoredDraftCounted,
  readAnonymousCreateFlowStateUntracked,
  resetAnonymousDraftWriteTracking,
  setInvitesPending,
  setTransferPendingFlag,
  writeAnonymousCreateFlowState,
} from "../../app/(app)/create/utils/anonymousDraftStorage";

describe("clearAnonymousCreateFlowStorage", () => {
  beforeEach(() => {
    localStorage.clear();
    clearPendingCommunityAvatarFile.mockReset();
    forgetFlushedCommunityAvatarUrl.mockReset();
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, '{"title":"Garden"}');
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
  afterEach(() => vi.restoreAllMocks());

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

  it("stores the step a person went on to without calling it a new draft", () => {
    expect(
      writeAnonymousCreateFlowState({
        title: "Garden",
        selectedCoreValueIds: ["solidarity"],
      }).ok,
    ).toBe(true);
    const rev = localStorage.getItem(CREATE_FLOW_ANONYMOUS_REV_KEY);
    const onValues = {
      title: "Garden",
      selectedCoreValueIds: ["solidarity"],
      currentStep: "core-values",
    } as const;

    expect(
      writeAnonymousCreateFlowState({
        ...onValues,
        selectedCoreValueIds: ["solidarity"],
      }),
    ).toEqual({ ok: true });
    expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_REV_KEY)).toBe(rev);
    expect(
      JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toEqual(onValues);
  });

  it("leaves the step another tab stored after its own", () => {
    const draft = { title: "Garden", currentStep: "core-values" } as const;
    writeAnonymousCreateFlowState(draft);
    const otherTab = JSON.stringify({ ...draft, currentStep: "review" });
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, otherTab);

    writeAnonymousCreateFlowState(draft);
    expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBe(otherTab);
  });

  it("says when the browser refused the answers", () => {
    writeAnonymousCreateFlowState({ title: "Garden" });
    const refuse = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
    const write = vi.spyOn(Storage.prototype, "setItem");
    write.mockImplementation(refuse);
    expect(writeAnonymousCreateFlowState({ title: "Garden North" })).toEqual({
      ok: false,
      reason: "refused",
    });
    // The answers are stored. Only the step is not.
    expect(
      writeAnonymousCreateFlowState({
        title: "Garden",
        currentStep: "community-size",
      }),
    ).toEqual({ ok: true });
    write.mockRestore();

    const read = vi.spyOn(Storage.prototype, "getItem");
    read.mockImplementation(refuse);
    expect(writeAnonymousCreateFlowState({ title: "Garden North" })).toEqual({
      ok: false,
      reason: "refused",
    });
    read.mockRestore();
    expect(writeAnonymousCreateFlowState({ title: "Garden North" })).toEqual({
      ok: true,
    });
  });
});

describe("areInvitesPending", () => {
  beforeEach(() => localStorage.clear());

  const sent = {
    title: "Riverside Food Shelf",
    selectedMembershipMethodIds: ["open-admission"],
    stakeholderEmails: ["rosa@example.org"],
  };

  it("knows only the link Send invitations asked for, while it is the last one", () => {
    setInvitesPending(sent, sent);
    expect(areInvitesPending("save-1", sent)).toBe(false);
    setTransferPendingFlag("save-1");
    expect(areInvitesPending("save-1", sent)).toBe(false);
    setInvitesPending(sent, sent);
    expect(areInvitesPending("save-1", sent)).toBe(true);
    expect(areInvitesPending("save-2", sent)).toBe(false);
    setTransferPendingFlag("save-2");
    expect(areInvitesPending("save-1", sent)).toBe(false);
    expect(areInvitesPending("save-2", sent)).toBe(false);
  });

  it("covers only the Rule and the list the press was for", () => {
    setTransferPendingFlag("save-1");
    setInvitesPending(sent, {
      ...sent,
      communitySaveEmail: "maya@example.org",
    });
    expect(
      areInvitesPending("save-1", { ...sent, currentStep: "final-review" }),
    ).toBe(true);
    for (const change of [
      { stakeholderEmails: ["rosa@example.org", "sam@example.org"] },
      { stakeholderEmails: [] },
      { selectedMembershipMethodIds: ["invitation-only"] },
      { title: "Oak Court" },
    ]) {
      expect(areInvitesPending("save-1", { ...sent, ...change })).toBe(false);
    }
  });

  it("needs a link that went out with what was pressed", () => {
    setTransferPendingFlag("save-1");
    for (const change of [
      { stakeholderEmails: ["rosa@example.org", "sam@example.org"] },
      { stakeholderEmails: ["sam@example.org"] },
      { selectedMembershipMethodIds: ["invitation-only"] },
    ]) {
      const other = { ...sent, ...change };
      setInvitesPending(sent, other);
      expect(areInvitesPending("save-1", other)).toBe(false);
      expect(areInvitesPending("save-1", sent)).toBe(false);
    }
    setInvitesPending(sent, {
      ...sent,
      stakeholderEmails: [" Rosa@example.org "],
      currentStep: "confirm-stakeholders",
    });
    expect(areInvitesPending("save-1", sent)).toBe(true);
  });

  it("goes with the transfer, so a reload sends nothing again", () => {
    for (const clear of [
      clearTransferPendingFlag,
      () => clearAnonymousCreateFlowStorage(),
    ]) {
      setTransferPendingFlag("save-1");
      setInvitesPending(sent, sent);
      clear();
      setTransferPendingFlag("save-1");
      expect(areInvitesPending("save-1", sent)).toBe(false);
    }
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
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, '{"title":"Garden"}');
    localStorage.setItem(CREATE_FLOW_TRANSFER_PENDING_KEY, "1");
  });

  it("removes the flag and leaves the stored draft", () => {
    clearTransferPendingFlag();
    expect(localStorage.getItem(CREATE_FLOW_TRANSFER_PENDING_KEY)).toBeNull();
    expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBe(
      '{"title":"Garden"}',
    );
  });
});

describe("the mark of a counted Rule", () => {
  const stored = () =>
    JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}");
  const store = (draft: object) =>
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));

  beforeEach(() => {
    localStorage.clear();
    resetAnonymousDraftWriteTracking();
  });

  it("is on every stored draft with an answer that a page reads", () => {
    store({ title: "Garden" });
    expect(readAnonymousCreateFlowStateUntracked()).toEqual({
      title: "Garden",
      startCounted: true,
    });
    expect(stored()).toEqual({ title: "Garden" });
    store({ currentStep: "community-name" });
    expect(readAnonymousCreateFlowStateUntracked()).toEqual({
      currentStep: "community-name",
    });
  });

  it("is not written before the draft has been counted", () => {
    writeAnonymousCreateFlowState({ title: "G" });
    writeAnonymousCreateFlowState({ title: "Garden" });
    writeAnonymousCreateFlowState({ title: "Garden", currentStep: "review" });
    expect(stored()).toEqual({ title: "Garden", currentStep: "review" });
  });

  it("stays when a page writes that has not heard of it", () => {
    writeAnonymousCreateFlowState({ title: "G" });
    expect(markStoredDraftCounted()).toBe("new");
    writeAnonymousCreateFlowState({ title: "Garden" });
    expect(stored()).toEqual({ title: "Garden", startCounted: true });
    writeAnonymousCreateFlowState({
      title: "Garden",
      previewSurfaceColor: "hsl(12, 50%, 80%)",
    });
    expect(stored()).toMatchObject({ title: "Garden", startCounted: true });
    expect(markStoredDraftCounted()).toBe("before");
  });

  it("is stored with the same answers too", () => {
    writeAnonymousCreateFlowState({ title: "Garden" });
    writeAnonymousCreateFlowState({ title: "Garden", startCounted: true });
    expect(stored()).toEqual({ title: "Garden", startCounted: true });
  });

  it.each([
    ["a draft put in its place", { title: "Mill Lane" }, { force: true }],
    [
      "the change of a finished Rule",
      { title: "Mill Lane", editingPublishedRuleId: "rule-1" },
      undefined,
    ],
  ])("does not go over to %s", (_what, next, options) => {
    writeAnonymousCreateFlowState({ title: "Garden" });
    markStoredDraftCounted();
    writeAnonymousCreateFlowState(next, options);
    expect(stored()).toEqual(next);
  });

  it("needs a new Rule with an answer", () => {
    expect(markStoredDraftCounted()).toBe("none");
    store({ title: "Garden", editingPublishedRuleId: "rule-1" });
    expect(markStoredDraftCounted()).toBe("none");
    expect(stored()).not.toHaveProperty("startCounted");
  });
});
