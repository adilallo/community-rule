import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { CreateFlowState } from "../../../app/(app)/create/types";
import messages from "../../../messages/en/index";

const deleteServerDraft = vi.fn();
const loadServerDraft = vi.fn();
const saveDraftToServer = vi.fn();
const updatePublishedRule = vi.fn();

vi.mock("../../../lib/create/buildPublishPayload", () => ({
  buildPublishPayload: vi.fn(() => ({
    ok: true as const,
    title: "T",
    summary: "S",
    document: {},
  })),
}));

vi.mock("../../../lib/create/api", () => ({
  deleteServerDraft: (...args: unknown[]) => deleteServerDraft(...args),
  loadServerDraft: (...args: unknown[]) => loadServerDraft(...args),
  saveDraftToServer: (...args: unknown[]) => saveDraftToServer(...args),
  updatePublishedRule: (...args: unknown[]) => updatePublishedRule(...args),
}));

vi.mock("../../../lib/create/lastPublishedRule", () => ({
  writeLastPublishedRule: vi.fn(),
}));

async function loadExitHook() {
  return import("../../../app/(app)/create/hooks/useCreateFlowExit");
}

describe("useCreateFlowExit", () => {
  const router = { push: vi.fn() };
  const clearState = vi.fn();
  const user = { id: "u1", email: "a@b.c" };

  beforeEach(async () => {
    vi.resetModules();
    vi.unstubAllEnvs();
    vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
    localStorage.clear();
    deleteServerDraft.mockReset();
    loadServerDraft.mockReset();
    saveDraftToServer.mockReset();
    updatePublishedRule.mockReset();
    router.push.mockReset();
    clearState.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("does not delete the server draft after updating a published rule (preserves other in-progress work)", async () => {
    updatePublishedRule.mockResolvedValue({ ok: true as const });

    const { useCreateFlowExit } = await loadExitHook();

    const state: CreateFlowState = {
      editingPublishedRuleId: "rule-1",
    };

    const { result } = renderHook(() =>
      useCreateFlowExit({
        state,
        currentStep: "edit-rule",
        clearState,
        router,
        user,
      }),
    );

    await act(async () => {
      await result.current({ saveDraft: true });
    });

    expect(updatePublishedRule).toHaveBeenCalledWith(
      "rule-1",
      expect.objectContaining({ title: "T" }),
    );
    expect(deleteServerDraft).not.toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith("/");
  });

  it("does not PUT an empty remnant over a saved server draft", async () => {
    saveDraftToServer.mockResolvedValue({ ok: true as const });

    const { useCreateFlowExit } = await loadExitHook();

    const { result } = renderHook(() =>
      useCreateFlowExit({
        state: {
          currentStep: "final-review",
          previewSurfaceColor: "hsl(12, 50%, 80%)",
        },
        currentStep: "final-review",
        clearState,
        router,
        user,
      }),
    );

    await act(async () => {
      await result.current({ saveDraft: true });
    });

    expect(saveDraftToServer).not.toHaveBeenCalled();
    expect(clearState).toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith("/");
  });

  describe("keeping the person's answers", () => {
    const draft: CreateFlowState = {
      title: "Maple Court",
      communityContext: "Twelve flats around one yard.",
    };
    const saveFailed = messages.create.topNav.draftSaveBannerDescription;

    async function exitWith(
      state: CreateFlowState,
      options: { saveDraft?: boolean; skipConfirm?: boolean },
    ) {
      const setDraftSaveBannerMessage = vi.fn();
      const { useCreateFlowExit } = await loadExitHook();
      const { result } = renderHook(() =>
        useCreateFlowExit({
          state,
          currentStep: "community-structure",
          clearState,
          router,
          user,
          setDraftSaveBannerMessage,
        }),
      );
      await act(async () => {
        await result.current(options);
      });
      return setDraftSaveBannerMessage;
    }

    it("forgets the answers from before once the new ones are saved, and not when that fails", async () => {
      const visit = await import(
        "../../../app/(app)/create/utils/communityCardVisit"
      );
      visit.startCommunityCardVisit("community-name", { title: "Oak Court" });
      saveDraftToServer.mockResolvedValue({ ok: false as const });
      await exitWith(draft, { saveDraft: true });
      expect(visit.readCommunityCardVisit()?.before.title).toBe("Oak Court");

      saveDraftToServer.mockResolvedValue({ ok: true as const });
      await exitWith(draft, { saveDraft: true });
      expect(visit.readCommunityCardVisit()).toBeNull();
    });

    it("saves to the account with the current step, then empties the browser copy", async () => {
      saveDraftToServer.mockResolvedValue({ ok: true as const });
      await exitWith(draft, { saveDraft: true });

      expect(saveDraftToServer).toHaveBeenCalledWith({
        ...draft,
        currentStep: "community-structure",
      });
      expect(clearState).toHaveBeenCalledTimes(1);
      expect(router.push).toHaveBeenCalledWith("/");
    });

    describe("before the account's draft has been read", () => {
      const markUnread = async (userId: string) =>
        (
          await import("../../../app/(app)/create/utils/unreadAccountDraft")
        ).markAccountDraftUnread(userId);

      it("saves the answers on top of what the account holds", async () => {
        await markUnread(user.id);
        loadServerDraft.mockResolvedValue({
          ok: true,
          draft: { title: "Oak Court", communityLocation: "Leeds" },
        });
        saveDraftToServer.mockResolvedValue({ ok: true as const });
        await exitWith(draft, { saveDraft: true });

        expect(saveDraftToServer).toHaveBeenCalledWith({
          ...draft,
          communityLocation: "Leeds",
          currentStep: "community-structure",
        });
        expect(clearState).toHaveBeenCalledTimes(1);
      });

      it("saves nothing, and stays, when the account's draft cannot be read", async () => {
        await markUnread(user.id);
        loadServerDraft.mockResolvedValue({ ok: false });
        const setBanner = await exitWith(draft, { saveDraft: true });

        expect(setBanner).toHaveBeenLastCalledWith(saveFailed);
        expect(saveDraftToServer).not.toHaveBeenCalled();
        expect(clearState).not.toHaveBeenCalled();
        expect(router.push).not.toHaveBeenCalled();
      });

      it("asks the account for nothing when another person's was unread", async () => {
        await markUnread("u2");
        saveDraftToServer.mockResolvedValue({ ok: true as const });
        await exitWith(draft, { saveDraft: true });

        expect(loadServerDraft).not.toHaveBeenCalled();
        expect(saveDraftToServer).toHaveBeenCalledTimes(1);
      });
    });

    it("leaves the draft in the browser when a logged-in person leaves without saving", async () => {
      await exitWith(draft, { saveDraft: false, skipConfirm: true });

      expect(router.push).toHaveBeenCalledWith("/");
      expect(clearState).not.toHaveBeenCalled();
      expect(saveDraftToServer).not.toHaveBeenCalled();
    });

    it("drops unsaved changes to a finished Rule, so they cannot open as a new draft", async () => {
      await exitWith(
        { ...draft, editingPublishedRuleId: "rule-1" },
        { saveDraft: false, skipConfirm: true },
      );

      expect(clearState).toHaveBeenCalledTimes(1);
      expect(updatePublishedRule).not.toHaveBeenCalled();
      expect(router.push).toHaveBeenCalledWith("/");
    });

    it("leaves the draft in the browser when account drafts are switched off", async () => {
      vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "false");
      await exitWith(draft, { saveDraft: true });

      expect(saveDraftToServer).not.toHaveBeenCalled();
      expect(clearState).not.toHaveBeenCalled();
      expect(router.push).toHaveBeenCalledWith("/");
    });

    it("still saves changes to a finished Rule when account drafts are switched off", async () => {
      vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "false");
      updatePublishedRule.mockResolvedValue({ ok: true as const });
      await exitWith(
        { ...draft, editingPublishedRuleId: "rule-1" },
        { saveDraft: true },
      );

      expect(updatePublishedRule).toHaveBeenCalledTimes(1);
      expect(clearState).toHaveBeenCalledTimes(1);
    });

    it.each([503, 413, undefined])(
      "stays on the step with the draft and no server text when the save fails (%s)",
      async (status) => {
        saveDraftToServer.mockResolvedValue({
          ok: false as const,
          message: "DATABASE_URL is not configured",
          status,
        });
        const banner = await exitWith(draft, { saveDraft: true });

        expect(banner).toHaveBeenCalledTimes(1);
        expect(banner).toHaveBeenCalledWith(saveFailed);
        expect(clearState).not.toHaveBeenCalled();
        expect(router.push).not.toHaveBeenCalled();
      },
    );

    it("shows no server text when saving a finished Rule fails", async () => {
      updatePublishedRule.mockResolvedValue({
        ok: false as const,
        error: "Service Unavailable",
        status: 503,
      });
      const banner = await exitWith(
        { ...draft, editingPublishedRuleId: "rule-1" },
        { saveDraft: true },
      );

      expect(banner).toHaveBeenCalledWith(saveFailed);
      expect(clearState).not.toHaveBeenCalled();
      expect(router.push).not.toHaveBeenCalled();
    });
  });
});
