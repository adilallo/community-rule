import { Suspense, use, useState } from "react";
import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { SettledCommunityLogo } from "../../../app/(app)/create/context/CommunityLogoUploadContext";
import type { CreateFlowState } from "../../../app/(app)/create/types";
import { useCreateFlowFinalize } from "../../../app/(app)/create/hooks/useCreateFlowFinalize";
import type { CheckRuleBeforeSave } from "../../../app/(app)/create/hooks/useReopenedRuleEdit";
import {
  addRuleStakeholder,
  deleteRuleStakeholder,
  deleteServerDraft,
  fetchRuleStakeholders,
  publishRule,
  updatePublishedRule,
} from "../../../lib/create/api";
import { buildPublishPayload } from "../../../lib/create/buildPublishPayload";
import { stateWithPendingCommunityAvatar } from "../../../lib/create/flushPendingCommunityAvatar";
import { pressGuestFinish } from "../../../app/(app)/create/utils/guestFinishId";
import messages from "../../../messages/en/index";
import {
  CREATE_FLOW_LAST_PUBLISHED_KEY,
  readLastPublishedRule,
  writeLastPublishedRule,
} from "../../../lib/create/lastPublishedRule";
import {
  clearAccountDraftUnread,
  markAccountDraftUnread,
} from "../../../app/(app)/create/utils/unreadAccountDraft";
import { answersVersion } from "../../../lib/create/finishedAnswers";
import { publishedRuleVersion } from "../../../lib/create/publishedRuleVersion";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../../app/(app)/create/utils/anonymousDraftStorage";
import { BOULDER_COLORADO } from "../../fixtures/places";
import { emptyRuleAgreement } from "../../../lib/ruleAgreement";
import { CREATE_FLOW_PENDING_KEEP_RULE_LOGIN_KEY } from "../../../lib/create/pendingKeepRuleLogin";
import {
  CREATE_FLOW_COMPLETED_CELEBRATE_QUERY,
  CREATE_FLOW_COMPLETED_CELEBRATE_VALUE,
} from "../../../app/(app)/create/utils/flowSteps";
import { keepWordsOf, ownersOfKeptWords } from "../../utils/keptWords";
import { ruleHasTheseAnswers, ruleIsUnchanged } from "../../utils/ruleSaveCheck";

vi.mock("../../../lib/create/buildPublishPayload", () => ({
  buildPublishPayload: vi.fn(() => ({
    ok: true as const,
    title: "Published title",
    summary: "Published summary",
    document: {},
  })),
}));

vi.mock("../../../lib/create/api", () => ({
  publishRule: vi.fn(),
  updatePublishedRule: vi.fn(),
  addRuleStakeholder: vi.fn(),
  deleteRuleStakeholder: vi.fn(),
  deleteServerDraft: vi.fn(),
  fetchRuleStakeholders: vi.fn(),
}));

vi.mock("../../../lib/create/flushPendingCommunityAvatar", () => ({
  stateWithPendingCommunityAvatar: vi.fn(async (state: CreateFlowState) => ({
    ok: true as const,
    state,
  })),
  forgetFlushedCommunityAvatarUrl: vi.fn(),
}));

vi.mock("../../../lib/create/lastPublishedRule", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../../../lib/create/lastPublishedRule")>();
  return {
    ...actual,
    writeLastPublishedRule: vi.fn(),
  };
});

const emptyState = {} as CreateFlowState;
const SAVED_VERSION = publishedRuleVersion({
  title: "Published title",
  summary: "Published summary",
  document: {},
});
const savedAt = "2026-01-01T00:00:00.000Z";
const signedIn = { id: "user-1", email: "owner@example.com" };
const MAIL_REFUSED = {
  ok: false,
  error: "Invitations were not sent",
  status: 502,
  mailFailed: true,
} as const;

describe("useCreateFlowFinalize", () => {
  const router = { push: vi.fn() };
  const updateState = vi.fn();
  const openLogin = vi.fn();
  const onGuestPublished = vi.fn();
  const onPublished = vi.fn();

  beforeEach(() => {
    vi.mocked(publishRule).mockReset();
    vi.mocked(updatePublishedRule).mockReset();
    vi.mocked(deleteServerDraft).mockReset();
    vi.mocked(deleteServerDraft).mockResolvedValue(true);
    vi.mocked(fetchRuleStakeholders).mockReset();
    vi.mocked(addRuleStakeholder).mockReset();
    vi.mocked(addRuleStakeholder).mockResolvedValue({ ok: true });
    vi.mocked(deleteRuleStakeholder).mockReset();
    vi.mocked(deleteRuleStakeholder).mockResolvedValue({ ok: true });
    vi.mocked(writeLastPublishedRule).mockReset();
    vi.mocked(stateWithPendingCommunityAvatar).mockReset();
    vi.mocked(stateWithPendingCommunityAvatar).mockImplementation(
      async (state) => ({ ok: true as const, state }),
    );
    router.push.mockReset();
    updateState.mockReset();
    openLogin.mockReset();
    onGuestPublished.mockReset();
    onPublished.mockReset();
    sessionStorage.clear();
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("routes with celebrate query after initial POST publish", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "new-rule-id",
      title: "Published title",
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: { serverDraftRevision: savedAt },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: signedIn,
      }),
    );

    await act(async () => {
      await result.current.finalize();
    });

    expect(router.push).toHaveBeenCalledWith(
      `/create/completed?${CREATE_FLOW_COMPLETED_CELEBRATE_QUERY}=${CREATE_FLOW_COMPLETED_CELEBRATE_VALUE}`,
    );
    expect(updatePublishedRule).not.toHaveBeenCalled();
    expect(writeLastPublishedRule).toHaveBeenCalledWith({
      id: "new-rule-id",
      title: "Published title",
      summary: "Published summary",
      document: {},
      agreement: emptyRuleAgreement(),
      ownerEmail: "owner@example.com",
    });
    expect(
      sessionStorage.getItem(CREATE_FLOW_PENDING_KEEP_RULE_LOGIN_KEY),
    ).toBeNull();
    expect(vi.mocked(deleteServerDraft).mock.calls).toEqual([
      [savedAt, signedIn.id],
    ]);
    expect(updateState).toHaveBeenCalledWith({
      editingPublishedRuleId: undefined,
    });
    expect(onPublished).not.toHaveBeenCalled();
  });

  it.each([
    ["a new Rule", {}],
    [
      "a changed Rule",
      { editingPublishedRuleId: "existing-id", cardsKeepingStoredWords: {} },
    ],
  ])("sends the picked place beside %s, not inside it", async (_name, state) => {
    vi.mocked(buildPublishPayload).mockReturnValueOnce({
      ok: true,
      title: "Published title",
      document: {},
      communityPlace: BOULDER_COLORADO,
    });
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "new-rule-id",
      title: "Published title",
    });
    vi.mocked(updatePublishedRule).mockResolvedValue({ ok: true });
    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state,
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: signedIn,
      }),
    );
    await act(async () => {
      await result.current.finalize();
    });

    const sent =
      vi.mocked(publishRule).mock.calls[0]?.[0] ??
      vi.mocked(updatePublishedRule).mock.calls[0]?.[1];
    expect(sent).toMatchObject({
      document: {},
      communityPlace: BOULDER_COLORADO,
    });
    expect(
      vi.mocked(writeLastPublishedRule).mock.calls[0]?.[0],
    ).not.toHaveProperty("communityPlace");
  });

  it("clears the in-progress draft after a successful first publish", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "new-rule-id",
      title: "Published title",
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: { serverDraftRevision: savedAt },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: signedIn,
        onPublished,
      }),
    );

    await act(async () => {
      await result.current.finalize();
    });

    expect(deleteServerDraft).toHaveBeenCalledTimes(1);
    expect(onPublished).toHaveBeenCalledTimes(1);
  });

  it("clears the browser draft after a saved edit without deleting a server draft", async () => {
    vi.mocked(updatePublishedRule).mockResolvedValue({ ok: true });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: {
          ...emptyState,
          editingPublishedRuleId: "existing-id",
          cardsKeepingStoredWords: {},
        },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/edit-rule",
        sessionUser: signedIn,
        onPublished,
      }),
    );

    await act(async () => {
      await result.current.finalize();
    });

    expect(deleteServerDraft).not.toHaveBeenCalled();
    expect(onPublished).toHaveBeenCalledTimes(1);
  });

  it("deletes the account's draft a saved edit came from, and only that save", async () => {
    vi.mocked(updatePublishedRule).mockResolvedValue({ ok: true });
    const savedAt = "2026-12-20T10:00:00.000Z";

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: {
          ...emptyState,
          editingPublishedRuleId: "existing-id",
          cardsKeepingStoredWords: {},
          serverDraftRevision: savedAt,
        },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/edit-rule",
        sessionUser: signedIn,
        onPublished,
      }),
    );
    await act(async () => {
      await result.current.finalize();
    });

    expect(vi.mocked(deleteServerDraft).mock.calls).toEqual([
      [savedAt, signedIn.id],
    ]);
    expect(onPublished).toHaveBeenCalledTimes(1);
  });

  it("keeps the account's draft when the edit was refused", async () => {
    vi.mocked(updatePublishedRule).mockResolvedValue({
      ok: false,
      error: "Rule not found",
      status: 404,
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: {
          ...emptyState,
          editingPublishedRuleId: "existing-id",
          cardsKeepingStoredWords: {},
          serverDraftRevision: "2026-12-20T10:00:00.000Z",
        },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/edit-rule",
        sessionUser: signedIn,
        onPublished,
      }),
    );
    await act(async () => {
      await result.current.finalize();
    });

    expect(deleteServerDraft).not.toHaveBeenCalled();
    expect(onPublished).not.toHaveBeenCalled();
  });

  it("leaves a saved draft that was never shown here on the account", async () => {
    markAccountDraftUnread(signedIn.id);
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "new-rule-id",
      title: "Published title",
    });
    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: { serverDraftRevision: savedAt },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: signedIn,
        onPublished,
      }),
    );
    await act(async () => {
      await result.current.finalize();
    });
    clearAccountDraftUnread();

    expect(onPublished).toHaveBeenCalledTimes(1);
    expect(vi.mocked(publishRule).mock.calls[0]?.[0].draft).toBeUndefined();
    expect(deleteServerDraft).not.toHaveBeenCalled();
  });

  it("names no saved draft when it arrives while the logo uploads", async () => {
    markAccountDraftUnread(signedIn.id);
    vi.mocked(stateWithPendingCommunityAvatar).mockImplementation(
      async (state) => {
        clearAccountDraftUnread();
        return { ok: true as const, state };
      },
    );
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "new-rule-id",
      title: "Published title",
    });
    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: { title: "River Club" },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: signedIn,
        onPublished,
      }),
    );
    await act(async () => {
      await result.current.finalize();
    });

    expect(vi.mocked(publishRule).mock.calls[0]?.[0].draft).toBeUndefined();
    expect(deleteServerDraft).not.toHaveBeenCalled();
  });

  it("retries clearing the server draft when the first delete fails", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "new-rule-id",
      title: "Published title",
    });
    vi.mocked(deleteServerDraft)
      .mockResolvedValueOnce(false)
      .mockResolvedValueOnce(true);

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: { serverDraftRevision: savedAt },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: signedIn,
      }),
    );

    await act(async () => {
      await result.current.finalize();
    });

    expect(deleteServerDraft).toHaveBeenCalledTimes(2);
  });

  it("does not publish while the session is unresolved", async () => {
    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: emptyState,
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: undefined,
      }),
    );

    await act(async () => {
      await result.current.finalize();
    });

    expect(publishRule).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("omits stakeholder emails when a guest publishes with invites in state", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "guest-rule-id",
      title: "Published title",
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: {
          ...emptyState,
          stakeholderEmails: ["invitee@example.com"],
        },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: null,
        onGuestPublished,
      }),
    );

    await act(async () => {
      await result.current.finalize();
    });

    expect(publishRule).toHaveBeenCalledWith(
      {
        title: "Published title",
        summary: "Published summary",
        document: {},
        finishId: expect.any(String),
        finishPressedAt: expect.any(Number),
      },
      undefined,
    );
    expect(onGuestPublished).toHaveBeenCalledWith({ skippedInvites: true });
    expect(writeLastPublishedRule).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "guest-rule-id",
        guestBanner: "invitesSkipped",
      }),
    );
    expect(openLogin).not.toHaveBeenCalled();
    expect(
      sessionStorage.getItem(CREATE_FLOW_PENDING_KEEP_RULE_LOGIN_KEY),
    ).toBeNull();
    expect(router.push).toHaveBeenCalledWith(
      `/create/completed?${CREATE_FLOW_COMPLETED_CELEBRATE_QUERY}=${CREATE_FLOW_COMPLETED_CELEBRATE_VALUE}`,
    );
  });

  it("publishes a guest logo that was only staged in the browser", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "guest-rule-id",
      title: "Published title",
    });
    vi.mocked(stateWithPendingCommunityAvatar).mockResolvedValue({
      ok: true,
      state: {
        communityAvatarFileName: "logo.png",
        communityAvatarUrl: "/api/uploads/guest-logo",
      },
    });
    vi.mocked(buildPublishPayload).mockImplementationOnce((draft) => ({
      ok: true as const,
      title: "Published title",
      summary: "Published summary",
      document: {
        communityAvatarUrl: draft.communityAvatarUrl,
      },
    }));

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: { communityAvatarFileName: "logo.png" },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: null,
        onGuestPublished,
      }),
    );

    await act(async () => {
      await result.current.finalize();
    });

    expect(publishRule).toHaveBeenCalledWith(
      {
        title: "Published title",
        summary: "Published summary",
        document: { communityAvatarUrl: "/api/uploads/guest-logo" },
        finishId: expect.any(String),
        finishPressedAt: expect.any(Number),
      },
      undefined,
    );
    expect(updateState).toHaveBeenCalledWith({
      communityAvatarUrl: "/api/uploads/guest-logo",
    });
  });

  it("does not publish when the staged logo fails to upload", async () => {
    vi.mocked(stateWithPendingCommunityAvatar).mockResolvedValue({
      ok: false,
      reason: "upload_failed",
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: { communityAvatarFileName: "logo.png" },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: null,
      }),
    );

    await act(async () => {
      await result.current.finalize();
    });

    expect(publishRule).not.toHaveBeenCalled();
    expect(result.current.publishBannerMessage).toBe(
      messages.create.upload.errors.generic,
    );
    expect(result.current.isPublishing).toBe(false);
  });

  it("stays busy until the finished page opens, and can be pressed again when it does not", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "guest-rule-id",
      title: "Published title",
    });
    let showPage = () => {};
    const { result } = renderHook(
      () => {
        const [state, setState] = useState<CreateFlowState>({
          title: "Garden",
        });
        const [page, setPage] = useState<Promise<void> | null>(null);
        if (page) use(page);
        router.push.mockImplementation(() =>
          setPage(new Promise((resolve) => (showPage = resolve))),
        );
        return useCreateFlowFinalize({
          state,
          router,
          openLogin,
          updateState,
          loginReturnPath: "/create/final-review",
          sessionUser: null,
          checkBeforeSave: ruleIsUnchanged,
          onPublished: () => setState({}),
        });
      },
      {
        wrapper: ({ children }) => <Suspense>{children}</Suspense>,
      },
    );
    await act(() => result.current.finalize());
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(result.current.isPublishing).toBe(true);

    await act(async () => showPage());
    expect(result.current.isPublishing).toBe(false);

    await act(() => result.current.finalize());
    expect(publishRule).toHaveBeenCalledTimes(1);
    expect(result.current.publishBannerMessage).toBeNull();
    expect(router.push).toHaveBeenCalledTimes(2);
    expect(router.push.mock.calls[1]).toEqual(router.push.mock.calls[0]);
    expect(result.current.isPublishing).toBe(true);

    // A page that never opens.
    vi.useFakeTimers();
    await act(async () => showPage());
    await act(() => result.current.finalize());
    await act(async () => vi.advanceTimersByTime(14_000));
    expect(result.current.isPublishing).toBe(true);
    await act(async () => vi.advanceTimersByTime(2_000));
    expect(result.current.isPublishing).toBe(false);
    await act(() => result.current.finalize());
    expect(router.push).toHaveBeenCalledTimes(4);
    await act(async () => showPage());
    vi.useRealTimers();
  });

  it("waits for a logo that is still being sent, and publishes with it", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "guest-rule-id",
      title: "Published title",
    });
    let finish = () => {};
    const settledLogo = () =>
      new Promise<SettledCommunityLogo>((resolve) => {
        finish = () =>
          resolve({
            ok: true,
            answers: { communityAvatarUrl: "/api/uploads/late" },
          });
      });
    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        state: emptyState,
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: null,
        settledLogo,
        checkBeforeSave: ruleIsUnchanged,
      }),
    );

    let finalizing: Promise<void> | undefined;
    await act(async () => {
      finalizing = result.current.finalize();
    });
    expect(result.current.isPublishing).toBe(true);
    expect(buildPublishPayload).not.toHaveBeenCalled();
    const { finishPressedAt: newer } = pressGuestFinish();
    await act(async () => {
      finish();
      await finalizing;
    });
    expect(buildPublishPayload).toHaveBeenCalledWith(
      expect.objectContaining({ communityAvatarUrl: "/api/uploads/late" }),
    );
    expect(
      vi.mocked(publishRule).mock.lastCall![0].finishPressedAt,
    ).toBeLessThan(newer);
  });

  it("stops with a message when that logo fails", async () => {
    const settledLogo = async () => ({ ok: false }) as const;
    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        state: emptyState,
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: null,
        settledLogo,
        checkBeforeSave: ruleIsUnchanged,
      }),
    );
    await act(() => result.current.finalize());
    expect(publishRule).not.toHaveBeenCalled();
    expect(result.current.publishBannerMessage).toBe(
      messages.create.upload.errors.generic,
    );
    expect(result.current.isPublishing).toBe(false);
  });

  it("hints to claim later when a guest publishes without stakeholder emails", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "guest-rule-id",
      title: "Published title",
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: emptyState,
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: null,
        onGuestPublished,
      }),
    );

    await act(async () => {
      await result.current.finalize();
    });

    expect(publishRule).toHaveBeenCalledWith(
      {
        title: "Published title",
        summary: "Published summary",
        document: {},
        finishId: expect.any(String),
        finishPressedAt: expect.any(Number),
      },
      undefined,
    );
    expect(onGuestPublished).toHaveBeenCalledWith({ skippedInvites: false });
    expect(writeLastPublishedRule).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "guest-rule-id",
        guestBanner: "claimHint",
      }),
    );
    expect(openLogin).not.toHaveBeenCalled();
    expect(
      sessionStorage.getItem(CREATE_FLOW_PENDING_KEEP_RULE_LOGIN_KEY),
    ).toBeNull();
    expect(router.push).toHaveBeenCalledWith(
      `/create/completed?${CREATE_FLOW_COMPLETED_CELEBRATE_QUERY}=${CREATE_FLOW_COMPLETED_CELEBRATE_VALUE}`,
    );
  });

  it("passes stakeholderEmails to publishRule on initial publish", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "new-rule-id",
      title: "Published title",
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: {
          ...emptyState,
          stakeholderEmails: ["invitee@example.com"],
        },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: signedIn,
      }),
    );

    await act(async () => {
      await result.current.finalize();
    });

    expect(publishRule).toHaveBeenCalledWith(
      expect.objectContaining({
        stakeholderEmails: ["invitee@example.com"],
      }),
      signedIn.id,
    );
  });

  it("sends the message with the invitations and keeps it out of the Rule", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "new-rule-id",
      title: "Published title",
    });
    const state = {
      stakeholderEmails: ["invitee@example.com"],
      inviteMessage: "  We meet on Sunday.\r\nBring a chair. ",
    };
    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state,
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: signedIn,
      }),
    );
    await act(async () => {
      await result.current.finalize({ skipInvites: false });
    });
    expect(vi.mocked(publishRule).mock.calls[0]?.[0]).toMatchObject({
      document: {},
      inviteMessage: "We meet on Sunday.\nBring a chair.",
    });

    await act(async () => {
      await result.current.finalize({ skipInvites: true });
    });
    expect(vi.mocked(publishRule).mock.calls[1]?.[0]).not.toHaveProperty(
      "inviteMessage",
    );
    expect(
      JSON.stringify(vi.mocked(writeLastPublishedRule).mock.calls),
    ).not.toContain("Bring a chair");
  });

  it("omits stakeholder emails when skipInvites is set", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "new-rule-id",
      title: "Published title",
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: {
          ...emptyState,
          stakeholderEmails: ["invitee@example.com"],
          serverDraftRevision: savedAt,
        },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: signedIn,
      }),
    );

    await act(async () => {
      await result.current.finalize({ skipInvites: true });
    });

    expect(publishRule).toHaveBeenCalledWith(
      {
        title: "Published title",
        summary: "Published summary",
        document: {},
        draft: {
          revision: savedAt,
          answers: answersVersion({
            stakeholderEmails: ["invitee@example.com"],
          }),
        },
      },
      signedIn.id,
    );
  });

  it("does not blame the invitations when the Rule itself did not save", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: false,
      status: 500,
      error: "mail failed",
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: {
          ...emptyState,
          stakeholderEmails: ["invitee@example.com"],
        },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: signedIn,
      }),
    );

    await act(async () => {
      await result.current.finalize({ skipInvites: false });
    });

    expect(result.current.publishBannerTitle).toBe("Could not finish");
    expect(result.current.publishBannerMessage).toBe(
      "Your changes did not save. Check your connection and try again.",
    );
  });

  describe("a page that stays open after the send", () => {
    const onInvitesSent = vi.fn();
    const checkBeforeSave = vi.fn(ruleIsUnchanged);
    const send = async (
      state: CreateFlowState,
      options: Parameters<
        ReturnType<typeof useCreateFlowFinalize>["finalize"]
      >[0],
    ) => {
      const { result } = renderHook(() =>
        useCreateFlowFinalize({
          checkBeforeSave,
          state,
          router,
          openLogin,
          updateState,
          loginReturnPath: "/create/confirm-stakeholders",
          sessionUser: signedIn,
          onPublished,
          onInvitesSent,
        }),
      );
      await act(async () => {
        await result.current.finalize(options);
      });
      return result;
    };

    beforeEach(() => {
      onInvitesSent.mockReset();
      checkBeforeSave.mockClear();
      vi.mocked(fetchRuleStakeholders).mockResolvedValue([]);
      vi.mocked(publishRule).mockResolvedValue({
        ok: true,
        id: "new-rule-id",
        title: "Published title",
      });
    });

    it("is told who got a mail with a new Rule", async () => {
      await send(
        { ...emptyState, stakeholderEmails: ["a@example.com"] },
        { skipInvites: false },
      );
      expect(onInvitesSent).toHaveBeenCalledExactlyOnceWith({
        ruleId: "new-rule-id",
        emails: ["a@example.com"],
      });
      expect(onPublished).not.toHaveBeenCalled();
      expect(router.push).not.toHaveBeenCalled();
    });

    it("moves on as before when nobody was mailed", async () => {
      await send(
        { ...emptyState, stakeholderEmails: ["a@example.com"] },
        { skipInvites: true },
      );
      await send(emptyState, { skipInvites: false });
      expect(onInvitesSent).not.toHaveBeenCalled();
      expect(onPublished).toHaveBeenCalledTimes(2);
    });

    it("mails new people to a finished Rule without saving the Rule", async () => {
      await send(
        {
          ...emptyState,
          editingPublishedRuleId: "rule-1",
          stakeholderEmails: ["a@example.com"],
          inviteMessage: "We meet on Sunday.",
          serverDraftRevision: savedAt,
        },
        { invitesOnly: true },
      );
      expect(checkBeforeSave).not.toHaveBeenCalled();
      expect(vi.mocked(addRuleStakeholder).mock.calls).toEqual([
        ["rule-1", "a@example.com", "We meet on Sunday."],
      ]);
      expect(updatePublishedRule).not.toHaveBeenCalled();
      expect(publishRule).not.toHaveBeenCalled();
      expect(deleteServerDraft).not.toHaveBeenCalled();
      expect(deleteRuleStakeholder).not.toHaveBeenCalled();
      expect(onInvitesSent).toHaveBeenCalledExactlyOnceWith({
        ruleId: "rule-1",
        emails: ["a@example.com"],
      });
    });

    describe("and words kept on cards", () => {
      const invited = { stakeholderEmails: ["a@example.com"] };
      const edit = {
        editingPublishedRuleId: "rule-1",
        cardsKeepingStoredWords: {},
      };
      const all = ["draft", "rule-1", "rule-2"];

      beforeEach(() => {
        vi.mocked(updatePublishedRule).mockResolvedValue({ ok: true });
        keepWordsOf(undefined, "rule-1", "rule-2");
      });

      it.each<[string, CreateFlowState, object, string[]]>([
        [
          "go with the draft that is finished",
          {},
          { skipInvites: true },
          ["rule-1", "rule-2"],
        ],
        [
          "go with it also when its invitations are sent",
          invited,
          { skipInvites: false },
          ["rule-1", "rule-2"],
        ],
        [
          "of a changed Rule go with its save",
          edit,
          { skipInvites: true },
          ["draft", "rule-2"],
        ],
        [
          "stay when only invitations are sent",
          { ...edit, ...invited },
          { invitesOnly: true },
          all,
        ],
      ])("%s", async (_name, state, options, left) => {
        await send(state, options);
        expect(
          onPublished.mock.calls.length + onInvitesSent.mock.calls.length,
        ).toBe(1);
        expect(ownersOfKeptWords()).toEqual(left);
      });

      it.each<[string, object]>([
        ["the first answer", { failedEmails: ["a@example.com"] }],
        ["an answer that it was saved already", { alreadySaved: true }],
      ])(
        "go once the draft is a Rule, also when a mail fails: %s",
        async (_name, answer) => {
          vi.mocked(publishRule).mockResolvedValue({
            ok: true,
            id: "new-rule-id",
            title: "Published title",
            ...answer,
          });
          vi.mocked(addRuleStakeholder).mockResolvedValue(MAIL_REFUSED);
          await send(invited, { skipInvites: false });
          expect(updateState).toHaveBeenCalledWith(
            expect.objectContaining({
              editingPublishedRuleId: "new-rule-id",
              failedInviteEmails: ["a@example.com"],
            }),
          );
          expect(ownersOfKeptWords()).toEqual(["rule-1", "rule-2"]);
        },
      );

      it("stay when nothing was saved", async () => {
        const refused = { ok: false, error: "x", status: 500 } as const;
        vi.mocked(publishRule).mockResolvedValue(refused);
        vi.mocked(updatePublishedRule).mockResolvedValue(refused);
        await send({}, { skipInvites: true });
        await send(edit, { skipInvites: true });
        expect(ownersOfKeptWords()).toEqual(all);
      });
    });

    it("mails them also when the Rule could not be saved", async () => {
      const state = {
        ...emptyState,
        editingPublishedRuleId: "rule-1",
        stakeholderEmails: ["a@example.com"],
      };
      vi.mocked(stateWithPendingCommunityAvatar).mockResolvedValue({
        ok: false,
        reason: "upload_failed",
      });
      const withLogo = await send(state, { invitesOnly: true });
      vi.mocked(stateWithPendingCommunityAvatar).mockImplementation(
        async (state) => ({ ok: true as const, state }),
      );
      vi.mocked(buildPublishPayload).mockReturnValueOnce({
        ok: false,
        error: "missingCommunityName",
      });
      const withoutName = await send(state, { invitesOnly: true });

      expect(addRuleStakeholder).toHaveBeenCalledTimes(2);
      expect(onInvitesSent).toHaveBeenCalledTimes(2);
      for (const { current } of [withLogo, withoutName]) {
        expect(current.publishBannerMessage).toBeNull();
      }
      vi.mocked(buildPublishPayload).mockReset();
    });

    it.each([
      ["the logo is still being read", { cardsKeepingStoredWords: {} }],
      ["the stored words cannot be read", {}],
    ])("mails them while %s", async (_case, marks) => {
      const settledLogo = vi.fn(() => new Promise<never>(() => {}));
      const fetchSpy = vi
        .spyOn(globalThis, "fetch")
        .mockRejectedValue(new Error("offline"));
      const { result } = renderHook(() =>
        useCreateFlowFinalize({
          checkBeforeSave,
          state: {
            ...emptyState,
            ...marks,
            editingPublishedRuleId: "rule-1",
            stakeholderEmails: ["a@example.com"],
          },
          router,
          openLogin,
          updateState,
          loginReturnPath: "/create/confirm-stakeholders",
          sessionUser: signedIn,
          settledLogo,
          onInvitesSent,
        }),
      );
      await act(async () => {
        await Promise.race([
          result.current.finalize({ invitesOnly: true }),
          new Promise((resolve) => setTimeout(resolve, 200)),
        ]);
      });

      expect(onInvitesSent).toHaveBeenCalledExactlyOnceWith({
        ruleId: "rule-1",
        emails: ["a@example.com"],
      });
      expect(settledLogo).not.toHaveBeenCalled();
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(result.current.publishBannerMessage).toBeNull();
    });

    it("does nothing for a finished Rule that is not here yet", async () => {
      const result = await send(
        { ...emptyState, stakeholderEmails: ["a@example.com"] },
        { invitesOnly: true },
      );
      expect(publishRule).not.toHaveBeenCalled();
      expect(addRuleStakeholder).not.toHaveBeenCalled();
      expect(onInvitesSent).not.toHaveBeenCalled();
      expect(result.current.isPublishing).toBe(false);
    });

    it("remembers who has their mail when one of two fails", async () => {
      vi.mocked(addRuleStakeholder)
        .mockResolvedValueOnce({ ok: true })
        .mockResolvedValueOnce(MAIL_REFUSED);
      const result = await send(
        {
          ...emptyState,
          editingPublishedRuleId: "rule-1",
          stakeholderEmails: ["a@example.com", "b@example.com"],
        },
        { invitesOnly: true },
      );
      expect(onInvitesSent).not.toHaveBeenCalled();
      expect(updateState).toHaveBeenCalledWith({
        editingPublishedRuleId: "rule-1",
        failedInviteEmails: ["b@example.com"],
        inviteAttempt: {
          emails: ["a@example.com", "b@example.com"],
          newRule: false,
          sent: ["a@example.com"],
        },
      });
      expect(result.current.isPublishing).toBe(false);
    });
  });

  it("stays on invite and names the addresses when some invitations fail", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "new-rule-id",
      title: "Published title",
      failedEmails: ["a@example.com", "b@example.com"],
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: {
          ...emptyState,
          stakeholderEmails: ["a@example.com", "b@example.com"],
        },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: signedIn,
      }),
    );

    await act(async () => {
      await result.current.finalize({ skipInvites: false });
    });

    expect(router.push).not.toHaveBeenCalled();
    expect(updateState).toHaveBeenCalledWith({
      editingPublishedRuleId: "new-rule-id",
      editingRuleVersion: SAVED_VERSION,
      failedInviteEmails: ["a@example.com", "b@example.com"],
      inviteAttempt: {
        emails: ["a@example.com", "b@example.com"],
        newRule: true,
        sent: [],
      },
    });
    expect(result.current.publishBannerTitle).toBe(
      "Two invitations did not send",
    );
    expect(result.current.publishBannerMessage).toBe(
      "Check a@example.com and b@example.com and send again.",
    );
  });

  it("invites failed addresses anew when an older draft is sent again", async () => {
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify({
        id: "new-rule-id",
        title: "Published title",
        summary: "Published summary",
        document: {},
      }),
    );
    vi.mocked(fetchRuleStakeholders).mockResolvedValue([
      {
        id: "s-a",
        email: "a@example.com",
        invitedAt: "2026-01-01T00:00:00.000Z",
        acceptedAt: null,
        status: "pending",
      },
      {
        id: "s-b",
        email: "b@example.com",
        invitedAt: "2026-01-01T00:00:00.000Z",
        acceptedAt: null,
        status: "pending",
      },
    ]);

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleHasTheseAnswers,
        state: {
          ...emptyState,
          editingPublishedRuleId: "new-rule-id",
          failedInviteEmails: ["a@example.com", "b@example.com"],
          stakeholderEmails: ["a@example.com", "b@example.com"],
        },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: signedIn,
      }),
    );

    await act(async () => {
      await result.current.finalize({ skipInvites: false });
    });

    expect(updatePublishedRule).not.toHaveBeenCalled();
    expect(publishRule).not.toHaveBeenCalled();
    expect(vi.mocked(deleteRuleStakeholder).mock.calls).toEqual([
      ["new-rule-id", "s-a"],
      ["new-rule-id", "s-b"],
    ]);
    expect(vi.mocked(addRuleStakeholder).mock.calls).toEqual([
      ["new-rule-id", "a@example.com", ""],
      ["new-rule-id", "b@example.com", ""],
    ]);
    expect(updateState).toHaveBeenCalledWith({
      editingPublishedRuleId: undefined,
      failedInviteEmails: [],
    });
    expect(router.push).toHaveBeenCalledWith(
      `/create/completed?${CREATE_FLOW_COMPLETED_CELEBRATE_QUERY}=${CREATE_FLOW_COMPLETED_CELEBRATE_VALUE}`,
    );
  });

  it("keeps the send-failed banner when a retry still cannot send", async () => {
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify({
        id: "new-rule-id",
        title: "Published title",
        summary: "Published summary",
        document: {},
      }),
    );
    vi.mocked(fetchRuleStakeholders).mockResolvedValue([
      {
        id: "s-a",
        email: "a@example.com",
        invitedAt: "2026-01-01T00:00:00.000Z",
        acceptedAt: null,
        status: "pending",
      },
      {
        id: "s-b",
        email: "b@example.com",
        invitedAt: "2026-01-01T00:00:00.000Z",
        acceptedAt: null,
        status: "pending",
      },
    ]);
    vi.mocked(addRuleStakeholder).mockImplementation(async (_ruleId, email) =>
      email === "a@example.com" ? { ok: true } : MAIL_REFUSED,
    );

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleHasTheseAnswers,
        state: {
          ...emptyState,
          editingPublishedRuleId: "new-rule-id",
          failedInviteEmails: ["a@example.com", "b@example.com"],
          stakeholderEmails: ["a@example.com", "b@example.com"],
        },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: signedIn,
      }),
    );

    await act(async () => {
      await result.current.finalize({ skipInvites: false });
    });

    expect(updatePublishedRule).not.toHaveBeenCalled();
    expect(addRuleStakeholder).toHaveBeenCalledTimes(2);
    expect(updateState).toHaveBeenCalledWith({
      editingPublishedRuleId: "new-rule-id",
      failedInviteEmails: ["b@example.com"],
      inviteAttempt: {
        emails: ["a@example.com", "b@example.com"],
        newRule: true,
        sent: ["a@example.com"],
      },
    });
    expect(result.current.publishBannerTitle).toBe(
      "One invitation did not send",
    );
    expect(result.current.publishBannerMessage).toBe(
      "Check b@example.com and send again.",
    );
    expect(router.push).not.toHaveBeenCalled();
  });

  it("saves an edit of a finished Rule without deleting a different saved draft", async () => {
    vi.mocked(updatePublishedRule).mockResolvedValue({ ok: true });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: {
          ...emptyState,
          editingPublishedRuleId: "  existing-id  ",
          cardsKeepingStoredWords: {},
        },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/edit-rule",
        sessionUser: signedIn,
      }),
    );

    await act(async () => {
      await result.current.finalize();
    });

    expect(router.push).toHaveBeenCalledWith(
      "/create/completed?ruleId=existing-id&saved=1",
    );
    expect(publishRule).not.toHaveBeenCalled();
    expect(updatePublishedRule).toHaveBeenCalledWith(
      "existing-id",
      expect.objectContaining({
        title: "Published title",
        summary: "Published summary",
        document: {},
      }),
    );
    expect(writeLastPublishedRule).toHaveBeenCalledWith({
      id: "existing-id",
      title: "Published title",
      summary: "Published summary",
      document: {},
      agreement: emptyRuleAgreement(),
      ownerEmail: "owner@example.com",
    });
    expect(deleteServerDraft).not.toHaveBeenCalled();
    expect(updateState).toHaveBeenCalledWith({
      editingPublishedRuleId: undefined,
    });
    expect(onPublished).not.toHaveBeenCalled();
  });

  it("keeps recorded agreement and finish date when an edit rewrites the snapshot, and marks the agreement as changed", async () => {
    sessionStorage.setItem(
      CREATE_FLOW_LAST_PUBLISHED_KEY,
      JSON.stringify({
        id: "existing-id",
        title: "Older title",
        document: { stale: true },
        finishedAt: "2026-01-01T00:00:00.000Z",
        agreement: {
          recorded: true,
          date: "25 April 2027",
          how: "Show of hands",
        },
        ownerEmail: "owner@example.com",
      }),
    );
    vi.mocked(updatePublishedRule).mockResolvedValue({
      ok: true,
      agreementChanged: true,
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: {
          ...emptyState,
          editingPublishedRuleId: "existing-id",
          cardsKeepingStoredWords: {},
        },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/edit-rule",
        sessionUser: signedIn,
      }),
    );

    await act(async () => {
      await result.current.finalize();
    });

    expect(writeLastPublishedRule).toHaveBeenCalledWith({
      id: "existing-id",
      title: "Published title",
      summary: "Published summary",
      document: {},
      finishedAt: "2026-01-01T00:00:00.000Z",
      agreement: {
        recorded: true,
        date: "25 April 2027",
        how: "Show of hands",
        changed: true,
      },
      ownerEmail: "owner@example.com",
    });
  });

  it("notes what the Rule says after a saved edit, and not after a refused one", async () => {
    const finalizeEdit = async () => {
      const { result } = renderHook(() =>
        useCreateFlowFinalize({
          checkBeforeSave: ruleIsUnchanged,
          state: {
            editingPublishedRuleId: "existing-id",
            cardsKeepingStoredWords: {},
            editingRuleVersion: "before",
          },
          router,
          openLogin,
          updateState,
          loginReturnPath: "/create/edit-rule",
          sessionUser: signedIn,
          onPublished,
        }),
      );
      await act(() => result.current.finalize());
    };
    vi.mocked(updatePublishedRule).mockResolvedValue({
      ok: false,
      error: "x",
      status: 500,
    });
    await finalizeEdit();
    expect(updateState).not.toHaveBeenCalled();

    vi.mocked(updatePublishedRule).mockResolvedValue({ ok: true });
    await finalizeEdit();
    expect(updateState).toHaveBeenCalledWith({
      editingRuleVersion: SAVED_VERSION,
    });
  });

  it("PATCHes when a guest finishes an edit of a rule this browser published", async () => {
    vi.mocked(updatePublishedRule).mockResolvedValue({ ok: true });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: {
          ...emptyState,
          editingPublishedRuleId: "guest-rule-1",
          cardsKeepingStoredWords: {},
        },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review?syncDraft=1",
        sessionUser: null,
        onGuestPublished,
      }),
    );

    await act(async () => {
      await result.current.finalize();
    });

    expect(updatePublishedRule).toHaveBeenCalledWith(
      "guest-rule-1",
      expect.objectContaining({
        title: "Published title",
        summary: "Published summary",
        document: {},
      }),
    );
    expect(publishRule).not.toHaveBeenCalled();
    expect(deleteServerDraft).not.toHaveBeenCalled();
    expect(openLogin).not.toHaveBeenCalled();
    expect(onGuestPublished).toHaveBeenCalledWith({ skippedInvites: false });
    expect(writeLastPublishedRule).toHaveBeenCalledWith({
      id: "guest-rule-1",
      title: "Published title",
      summary: "Published summary",
      document: {},
      agreement: emptyRuleAgreement(),
      guestBanner: "claimHint",
    });
    expect(updateState).toHaveBeenCalledWith({
      editingPublishedRuleId: undefined,
    });
    expect(
      sessionStorage.getItem(CREATE_FLOW_PENDING_KEEP_RULE_LOGIN_KEY),
    ).toBeNull();
    expect(router.push).toHaveBeenCalledWith(
      "/create/completed?ruleId=guest-rule-1&saved=1",
    );
  });

  it("publishes a new rule when a guest cannot update the leftover id", async () => {
    vi.mocked(updatePublishedRule).mockResolvedValue({
      ok: false,
      error: "Unauthorized",
      status: 401,
    });
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "new-guest-rule",
      title: "Published title",
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: {
          ...emptyState,
          editingPublishedRuleId: "stale-rule",
          cardsKeepingStoredWords: {},
        },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review?syncDraft=1",
        sessionUser: null,
        onGuestPublished,
      }),
    );

    await act(async () => {
      await result.current.finalize();
    });

    expect(updatePublishedRule).toHaveBeenCalledWith(
      "stale-rule",
      expect.anything(),
    );
    expect(publishRule).toHaveBeenCalled();
    expect(openLogin).not.toHaveBeenCalled();
    expect(writeLastPublishedRule).toHaveBeenCalledWith(
      expect.objectContaining({ id: "new-guest-rule" }),
    );
    expect(updateState).toHaveBeenCalledWith({
      editingPublishedRuleId: undefined,
    });
    expect(router.push).toHaveBeenCalledWith(
      `/create/completed?${CREATE_FLOW_COMPLETED_CELEBRATE_QUERY}=${CREATE_FLOW_COMPLETED_CELEBRATE_VALUE}`,
    );
  });

  describe("when a guest's edit of an account's Rule is refused", () => {
    const savedCopy = {
      id: "copy-1",
      title: "Cedar Tenants",
      document: {},
      copiedFromTitle: "Elm Street Garden",
    };
    const savedRule = {
      ...savedCopy,
      copiedFromTitle: undefined,
      ownerEmail: "owner@example.com",
    };
    const edit: CreateFlowState = {
      editingPublishedRuleId: "copy-1",
      title: "Cedar Tenants, changed",
      cardsKeepingStoredWords: {},
    };

    async function saveTwice(
      status: number,
      stored: object | null,
      sessionUser: typeof signedIn | null = null,
    ) {
      if (stored) {
        sessionStorage.setItem(
          CREATE_FLOW_LAST_PUBLISHED_KEY,
          JSON.stringify(stored),
        );
      }
      vi.mocked(updatePublishedRule).mockResolvedValue({
        ok: false,
        error: "Refused",
        status,
      });
      vi.mocked(publishRule).mockResolvedValue({
        ok: true,
        id: "second-rule",
        title: "Published title",
      });
      const { result } = renderHook(() =>
        useCreateFlowFinalize({
          state: edit,
          router,
          openLogin,
          updateState,
          loginReturnPath: "/create/edit-rule?syncDraft=1",
          sessionUser,
          checkBeforeSave: ruleIsUnchanged,
          onGuestPublished,
          onPublished,
        }),
      );
      for (let press = 0; press < 2; press += 1) {
        await act(async () => {
          await result.current.finalize();
        });
      }
      return result;
    }

    it.each([
      [401, "copy", savedCopy],
      [403, "copy", savedCopy],
      [404, "copy", savedCopy],
      [401, "own Rule", savedRule],
      [403, "own Rule", savedRule],
      [404, "own Rule", savedRule],
    ])(
      "asks for a login on every press after a %i for an account's %s, and loses nothing",
      async (status, _what, stored) => {
        const result = await saveTwice(status, stored);

        expect(openLogin.mock.calls).toEqual(
          Array(2).fill([
            { variant: "default", nextPath: "/create/edit-rule?syncDraft=1" },
          ]),
        );
        expect(result.current.isPublishing).toBe(false);
        expect(publishRule).not.toHaveBeenCalled();
        expect(onPublished).not.toHaveBeenCalled();
        expect(updateState).not.toHaveBeenCalled();
        expect(writeLastPublishedRule).not.toHaveBeenCalled();
        expect(router.push).not.toHaveBeenCalled();
      },
    );

    it.each([
      ["nothing about it", null],
      ["another copy", { ...savedCopy, id: "copy-2" }],
      ["a guest's own Rule", { ...savedRule, ownerEmail: null }],
      ["no owner", { ...savedRule, ownerEmail: undefined }],
      ["another Rule of an account", { ...savedRule, id: "rule-2" }],
    ])("publishes a new rule when this tab stored %s", async (_what, stored) => {
      await saveTwice(403, stored);

      expect(openLogin).not.toHaveBeenCalled();
      expect(publishRule).toHaveBeenCalled();
    });

    it("tells someone logged in as another person that it did not save", async () => {
      const result = await saveTwice(403, savedCopy, signedIn);

      expect(result.current.publishBannerMessage).toBe(
        messages.create.reviewAndComplete.publish.genericPublishFailed,
      );
      expect(openLogin).not.toHaveBeenCalled();
      expect(publishRule).not.toHaveBeenCalled();
    });
  });

  it("does not publish a second rule when a guest update fails on the server", async () => {
    vi.mocked(updatePublishedRule).mockResolvedValue({
      ok: false,
      error: "Database unavailable",
      status: 500,
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: {
          ...emptyState,
          editingPublishedRuleId: "guest-rule-1",
          cardsKeepingStoredWords: {},
        },
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review?syncDraft=1",
        sessionUser: null,
        onGuestPublished,
      }),
    );

    await act(async () => {
      await result.current.finalize();
    });

    expect(publishRule).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
    expect(result.current.publishBannerMessage).toBe(
      "Your changes did not save. Check your connection and try again.",
    );
  });

  it("opens keepRule login when a guest publish is unauthorized", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: false,
      error: "Unauthorized",
      status: 401,
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: emptyState,
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review?syncDraft=1",
        sessionUser: null,
        onGuestPublished,
      }),
    );

    await act(async () => {
      await result.current.finalize();
    });

    expect(openLogin).toHaveBeenCalledWith({
      variant: "keepRule",
      nextPath: "/create/completed",
    });
    expect(router.push).not.toHaveBeenCalled();
  });

  describe("a Finish that applies only to the account the page shows", () => {
    async function finishSignedIn() {
      const { result } = renderHook(() =>
        useCreateFlowFinalize({
          checkBeforeSave: ruleIsUnchanged,
          state: emptyState,
          router,
          openLogin,
          updateState,
          loginReturnPath: "/create/final-review?syncDraft=1",
          sessionUser: signedIn,
          onGuestPublished,
        }),
      );
      await act(async () => {
        await result.current.finalize();
      });
      expect(openLogin).toHaveBeenCalledExactlyOnceWith({
        variant: "default",
        nextPath: "/create/final-review?syncDraft=1",
      });
      expect(router.push).not.toHaveBeenCalled();
    }

    it("asks for a login when the Rule is refused", async () => {
      vi.mocked(publishRule).mockResolvedValue({
        ok: false,
        error: "x",
        status: 409,
        isOtherAccount: true,
      });
      await finishSignedIn();
    });

    it("asks for a login when the logo is refused, and sends no Rule", async () => {
      vi.mocked(stateWithPendingCommunityAvatar).mockResolvedValue({
        ok: false,
        reason: "logged_out",
      });
      await finishSignedIn();
      expect(publishRule).not.toHaveBeenCalled();
    });
  });

  it("sends the same id and a later time with every Finish of a guest's draft", async () => {
    vi.mocked(publishRule).mockResolvedValue({ ok: false, error: "No answer" });
    const { result, rerender } = renderHook(
      (state: CreateFlowState) =>
        useCreateFlowFinalize({
          state,
          router,
          openLogin,
          updateState,
          loginReturnPath: "/create/final-review",
          sessionUser: null,
          checkBeforeSave: ruleIsUnchanged,
          onGuestPublished,
        }),
      { initialProps: emptyState },
    );
    const press = () => act(() => result.current.finalize());
    const sent = () => vi.mocked(publishRule).mock.lastCall![0];

    await press();
    const first = sent();
    expect(first.finishId).toMatch(/^[0-9a-f]{64}$/);
    rerender({ summary: "Changed since" });
    await press();
    expect(sent().finishId).toBe(first.finishId);
    expect(sent().finishPressedAt).toBeGreaterThan(first.finishPressedAt!);
  });

  it("times a guest's press before it waits for the logo", async () => {
    vi.mocked(publishRule).mockResolvedValue({ ok: false, error: "No answer" });
    let logoArrives = () => {};
    vi.mocked(stateWithPendingCommunityAvatar).mockImplementationOnce(
      (state) =>
        new Promise((resolve) => {
          logoArrives = () => resolve({ ok: true, state });
        }),
    );
    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        state: emptyState,
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: null,
        checkBeforeSave: ruleIsUnchanged,
        onGuestPublished,
      }),
    );
    await act(async () => {
      const older = result.current.finalize();
      const { finishPressedAt: newer } = pressGuestFinish();
      logoArrives();
      await older;
      expect(
        vi.mocked(publishRule).mock.lastCall![0].finishPressedAt,
      ).toBeLessThan(newer);
    });
  });

  it("shows the saved Rule when it was changed after a guest's first Finish", async () => {
    const kept = {
      summary: "Edited summary",
      document: { answer: "edited" },
      agreement: {
        recorded: true,
        date: "25 April 2027",
        how: null,
        changed: false,
      },
    };
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "rule-1",
      title: "Edited title",
      kept,
    });
    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        state: emptyState,
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: null,
        checkBeforeSave: ruleIsUnchanged,
        onGuestPublished,
      }),
    );
    await act(() => result.current.finalize());
    expect(writeLastPublishedRule).toHaveBeenCalledWith(
      expect.objectContaining({ id: "rule-1", title: "Edited title", ...kept }),
    );
    expect(router.push).toHaveBeenCalled();
  });

  it("tells a guest that an account already holds the Rule", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: false,
      error: "This Rule is saved in an account",
      status: 409,
    });
    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        state: emptyState,
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: null,
        checkBeforeSave: ruleIsUnchanged,
        onGuestPublished,
      }),
    );
    await act(() => result.current.finalize());
    expect(result.current.publishBannerTitle).toBe(
      "This Rule is already saved in your account",
    );
    expect(result.current.publishBannerMessage).toBe(
      "Log in to see it. Your answers are still here.",
    );
    expect(writeLastPublishedRule).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("sends no such id for an account, whose Rules the server knows", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "rule-1",
      title: "Published title",
    });
    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        state: emptyState,
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: signedIn,
        checkBeforeSave: ruleIsUnchanged,
      }),
    );
    await act(() => result.current.finalize());
    const sent = vi.mocked(publishRule).mock.lastCall?.[0];
    expect(sent).not.toHaveProperty("finishId");
    expect(sent).not.toHaveProperty("finishPressedAt");
  });

  it("tells a guest how long to wait when anonymous publish is limited", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: false,
      error: "Too many requests",
      status: 429,
      retryAfterMs: 12_000,
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        checkBeforeSave: ruleIsUnchanged,
        state: emptyState,
        router,
        openLogin,
        updateState,
        loginReturnPath: "/create/final-review",
        sessionUser: null,
        onGuestPublished,
      }),
    );

    await act(async () => {
      await result.current.finalize();
    });

    expect(result.current.publishBannerTitle).toBe(
      "Your Rule was not saved",
    );
    expect(result.current.publishBannerMessage).toBe(
      "Wait a minute and try again.",
    );
    expect(router.push).not.toHaveBeenCalled();
  });

  describe("sending invitations for a Rule that is already saved", () => {
    const copy = messages.create.reviewAndComplete;
    const row = (
      email: string,
      status: "pending" | "accepted" = "pending",
    ) => ({
      id: `row-${email}`,
      email,
      invitedAt: "2026-01-01T00:00:00.000Z",
      acceptedAt: status === "accepted" ? "2026-01-02T00:00:00.000Z" : null,
      status,
    });

    function storeSavedRule(title = "Published title") {
      sessionStorage.setItem(
        CREATE_FLOW_LAST_PUBLISHED_KEY,
        JSON.stringify({
          id: "new-rule-id",
          title,
          summary: "Published summary",
          document: {},
          finishedAt: "2026-01-01T00:00:00.000Z",
        }),
      );
    }

    const ruleIsAsStored: CheckRuleBeforeSave = async () => ({
      outcome: "maySave",
      version: publishedRuleVersion(readLastPublishedRule()!),
    });

    function renderFinalize(
      state: Partial<CreateFlowState>,
      sessionUser: typeof signedIn | null = signedIn,
      checkBeforeSave = ruleIsAsStored,
    ) {
      return renderHook(() =>
        useCreateFlowFinalize({
          checkBeforeSave,
          state: state as CreateFlowState,
          router,
          openLogin,
          updateState,
          loginReturnPath: "/create/final-review",
          sessionUser,
          onPublished,
        }),
      ).result;
    }

    /** What the draft holds after a first publish left some invitations unsent. */
    function partlySent(
      stakeholderEmails: string[],
      failedInviteEmails: string[],
      attempted: string[],
    ): Partial<CreateFlowState> {
      return {
        editingPublishedRuleId: "new-rule-id",
        stakeholderEmails,
        failedInviteEmails,
        inviteAttempt: { emails: attempted, newRule: true },
      };
    }

    const celebrate = `/create/completed?${CREATE_FLOW_COMPLETED_CELEBRATE_QUERY}=${CREATE_FLOW_COMPLETED_CELEBRATE_VALUE}`;

    beforeEach(() => {
      storeSavedRule();
      vi.mocked(updatePublishedRule).mockResolvedValue({ ok: true });
    });

    it("invites the corrected address when every address was corrected", async () => {
      vi.mocked(fetchRuleStakeholders).mockResolvedValue([]);
      const result = renderFinalize({
        ...partlySent(
          ["rosa@example.org", "dev@example.org"],
          [],
          ["rosa@exmaple.org", "dev@exmaple.org"],
        ),
        serverDraftRevision: savedAt,
      });
      await act(async () => {
        await result.current.finalize({ skipInvites: false });
      });

      expect(vi.mocked(addRuleStakeholder).mock.calls).toEqual([
        ["new-rule-id", "rosa@example.org", ""],
        ["new-rule-id", "dev@example.org", ""],
      ]);
      expect(publishRule).not.toHaveBeenCalled();
      expect(updatePublishedRule).not.toHaveBeenCalled();
      expect(deleteServerDraft).toHaveBeenCalledTimes(1);
      expect(onPublished).toHaveBeenCalledTimes(1);
      expect(router.push).toHaveBeenCalledWith(celebrate);
    });

    it("sends again with the message the field holds now", async () => {
      vi.mocked(fetchRuleStakeholders).mockResolvedValue([]);
      const result = renderFinalize({
        ...partlySent(["a@example.org"], ["a@example.org"], ["a@example.org"]),
        inviteMessage: "We meet on Monday now.",
      });
      await act(async () => {
        await result.current.finalize({ skipInvites: false });
      });

      expect(vi.mocked(addRuleStakeholder).mock.calls).toEqual([
        ["new-rule-id", "a@example.org", "We meet on Monday now."],
      ]);
      expect(updatePublishedRule).not.toHaveBeenCalled();
    });

    it.each([
      ["the kind", { document: { orgType: "Collective" } }],
      ["the words of the place", { document: { communityLocation: "Boulder" } }],
      ["the picked place", { document: {}, communityPlace: BOULDER_COLORADO }],
    ])("saves %s when it changed before the second send", async (_what, answers) => {
      vi.mocked(fetchRuleStakeholders).mockResolvedValue([]);
      vi.mocked(buildPublishPayload).mockReturnValueOnce({
        ok: true,
        title: "Published title",
        summary: "Published summary",
        ...answers,
      });
      const result = renderFinalize(
        partlySent(["rosa@example.org"], [], ["rosa@exmaple.org"]),
      );
      await act(async () => {
        await result.current.finalize({ skipInvites: false });
      });

      expect(updatePublishedRule).toHaveBeenCalledTimes(1);
      expect(updatePublishedRule).toHaveBeenCalledWith(
        "new-rule-id",
        expect.objectContaining(answers),
      );
      expect(router.push).toHaveBeenCalledWith(celebrate);
    });

    it("sends to a corrected address, a new one and the one still failed, and to nobody twice", async () => {
      vi.mocked(fetchRuleStakeholders).mockResolvedValue([
        row("sent@example.org"),
        row("reading@example.org", "accepted"),
      ]);
      const result = renderFinalize(
        partlySent(
          [
            "sent@example.org",
            "Reading@example.org",
            "failed@example.org",
            "corrected@example.org",
            "new@example.org",
            "owner@example.com",
          ],
          ["failed@example.org"],
          [
            "sent@example.org",
            "reading@example.org",
            "failed@example.org",
            "corected@example.org",
          ],
        ),
      );
      await act(async () => {
        await result.current.finalize({ skipInvites: false });
      });

      expect(
        vi.mocked(addRuleStakeholder).mock.calls.map(([, email]) => email),
      ).toEqual([
        "failed@example.org",
        "corrected@example.org",
        "new@example.org",
      ]);
      expect(deleteRuleStakeholder).not.toHaveBeenCalled();
      expect(router.push).toHaveBeenCalledWith(celebrate);
    });

    it("names only the addresses that still did not send", async () => {
      vi.mocked(fetchRuleStakeholders).mockResolvedValue([
        row("sent@example.org"),
      ]);
      vi.mocked(addRuleStakeholder).mockImplementation(async (_id, email) =>
        email === "bad@example.org" ? MAIL_REFUSED : { ok: true },
      );
      const result = renderFinalize(
        partlySent(
          ["sent@example.org", "bad@example.org", "good@example.org"],
          ["bad@example.org"],
          ["sent@example.org", "bad@example.org"],
        ),
      );
      await act(async () => {
        await result.current.finalize({ skipInvites: false });
      });

      expect(updateState).toHaveBeenLastCalledWith({
        editingPublishedRuleId: "new-rule-id",
        failedInviteEmails: ["bad@example.org"],
        inviteAttempt: {
          emails: ["sent@example.org", "bad@example.org", "good@example.org"],
          newRule: true,
          sent: ["sent@example.org", "good@example.org"],
        },
      });
      expect(result.current.publishBannerTitle).toBe(
        "One invitation did not send",
      );
      expect(result.current.publishBannerMessage).toBe(
        "Check bad@example.org and send again.",
      );
      expect(router.push).not.toHaveBeenCalled();
      expect(onPublished).not.toHaveBeenCalled();
    });

    it("takes back the invitation of someone removed after it was sent", async () => {
      vi.mocked(fetchRuleStakeholders).mockResolvedValue([
        row("removed@example.org"),
        row("kept@example.org"),
        row("from-profile@example.org"),
      ]);
      const result = renderFinalize(
        partlySent(
          ["kept@example.org"],
          [],
          ["removed@example.org", "kept@example.org", "failed@example.org"],
        ),
      );
      await act(async () => {
        await result.current.finalize({ skipInvites: true });
      });

      expect(vi.mocked(deleteRuleStakeholder).mock.calls).toEqual([
        ["new-rule-id", "row-removed@example.org"],
      ]);
      expect(addRuleStakeholder).not.toHaveBeenCalled();
      expect(router.push).toHaveBeenCalledWith(celebrate);
    });

    it("stays on the page when a removal does not save", async () => {
      vi.mocked(fetchRuleStakeholders).mockResolvedValue([
        row("removed@example.org"),
      ]);
      vi.mocked(deleteRuleStakeholder).mockResolvedValue({
        ok: false,
        error: "Internal error",
        status: 500,
      });
      const result = renderFinalize(
        partlySent(["new@example.org"], [], ["removed@example.org"]),
      );
      await act(async () => {
        await result.current.finalize({ skipInvites: false });
      });

      expect(result.current.publishBannerMessage).toBe(
        copy.publish.changesNotSaved,
      );
      expect(addRuleStakeholder).not.toHaveBeenCalled();
      expect(router.push).not.toHaveBeenCalled();
    });

    it("finishes without inviting and sends nothing after a partial send", async () => {
      vi.mocked(fetchRuleStakeholders).mockResolvedValue([]);
      const result = renderFinalize(
        partlySent(
          ["failed@example.org"],
          ["failed@example.org"],
          ["failed@example.org"],
        ),
      );
      await act(async () => {
        await result.current.finalize({ skipInvites: true });
      });

      expect(addRuleStakeholder).not.toHaveBeenCalled();
      expect(publishRule).not.toHaveBeenCalled();
      expect(router.push).toHaveBeenCalledWith(celebrate);
    });

    it("stops at the daily limit, keeps the Rule and shows the limit's own words", async () => {
      const cap =
        "You can send up to 300 invitations a day. Ask an organizer if your community needs more.";
      vi.mocked(fetchRuleStakeholders).mockResolvedValue([]);
      vi.mocked(addRuleStakeholder)
        .mockResolvedValueOnce({ ok: true })
        .mockResolvedValue({ ok: false, error: cap, status: 429 });
      const result = renderFinalize(
        partlySent(["a@example.org", "b@example.org", "c@example.org"], [], []),
      );
      await act(async () => {
        await result.current.finalize({ skipInvites: false });
      });

      expect(addRuleStakeholder).toHaveBeenCalledTimes(2);
      expect(result.current.publishBannerTitle).toBe(
        "Two invitations did not send",
      );
      expect(result.current.publishBannerMessage).toBe(cap);
      expect(updateState).toHaveBeenLastCalledWith(
        expect.objectContaining({
          failedInviteEmails: ["b@example.org", "c@example.org"],
        }),
      );
      expect(router.push).not.toHaveBeenCalled();
    });

    it("does not call a refused address the 300 limit once 300 people are invited", async () => {
      const people = Array.from({ length: 299 }, (_, i) => `p${i}@example.org`);
      vi.mocked(fetchRuleStakeholders).mockResolvedValue(
        people.map((email) => row(email)),
      );
      vi.mocked(addRuleStakeholder).mockImplementation(async (_id, email) =>
        email.startsWith("<")
          ? { ok: false, error: "Invalid email", status: 400 }
          : { ok: true },
      );
      const result = renderFinalize(
        partlySent(
          [...people, "last@example.org", "<dev@example.org>"],
          ["<dev@example.org>"],
          people,
        ),
      );
      await act(async () => {
        await result.current.finalize({ skipInvites: false });
      });

      expect(vi.mocked(addRuleStakeholder).mock.calls).toEqual([
        ["new-rule-id", "last@example.org", ""],
      ]);
      expect(result.current.publishBannerMessage).not.toBe("Invalid email");
      expect(updateState).toHaveBeenLastCalledWith(
        expect.objectContaining({ failedInviteEmails: ["<dev@example.org>"] }),
      );
    });

    it("waits out a short limit and sends the rest", async () => {
      vi.useFakeTimers();
      try {
        vi.mocked(fetchRuleStakeholders).mockResolvedValue([]);
        vi.mocked(addRuleStakeholder)
          .mockResolvedValueOnce({
            ok: false,
            error: "Too many requests",
            status: 429,
            retryAfterMs: 900,
          })
          .mockResolvedValue({ ok: true });
        const result = renderFinalize(partlySent(["a@example.org"], [], []));
        await act(async () => {
          const done = result.current.finalize({ skipInvites: false });
          await vi.advanceTimersByTimeAsync(0);
          expect(addRuleStakeholder).toHaveBeenCalledTimes(1);
          await vi.advanceTimersByTimeAsync(900);
          await done;
        });

        expect(addRuleStakeholder).toHaveBeenCalledTimes(2);
        expect(router.push).toHaveBeenCalledWith(celebrate);
      } finally {
        vi.useRealTimers();
      }
    });

    it("stops after the first dropped connection and keeps the unsent addresses", async () => {
      vi.mocked(fetchRuleStakeholders).mockResolvedValue([]);
      vi.mocked(addRuleStakeholder).mockResolvedValue({
        ok: false,
        error: "Something went wrong. Check your connection and try again.",
        status: 0,
      });
      const result = renderFinalize(
        partlySent(["a@example.org", "b@example.org"], [], []),
      );
      await act(async () => {
        await result.current.finalize({ skipInvites: false });
      });

      expect(addRuleStakeholder).toHaveBeenCalledTimes(1);
      expect(updateState).toHaveBeenLastCalledWith(
        expect.objectContaining({
          failedInviteEmails: ["a@example.org", "b@example.org"],
        }),
      );
      expect(router.push).not.toHaveBeenCalled();
    });

    it("does not call sent invitations failed when the list cannot be read", async () => {
      vi.mocked(fetchRuleStakeholders).mockResolvedValue(null);
      const result = renderFinalize(
        partlySent(
          ["sent@example.org", "failed@example.org"],
          ["failed@example.org"],
          ["sent@example.org", "failed@example.org"],
        ),
      );
      await act(async () => {
        await result.current.finalize({ skipInvites: false });
      });

      expect(addRuleStakeholder).not.toHaveBeenCalled();
      expect(result.current.publishBannerTitle).toBe("Could not finish");
      expect(result.current.publishBannerMessage).toBe(
        "Your Rule is saved. Check your connection and try again.",
      );
      expect(updateState).not.toHaveBeenCalledWith(
        expect.objectContaining({
          failedInviteEmails: expect.arrayContaining(["sent@example.org"]),
        }),
      );
      expect(router.push).not.toHaveBeenCalled();
    });

    it("saves an edit made between the failed send and the retry, before inviting", async () => {
      storeSavedRule("An older title");
      vi.mocked(fetchRuleStakeholders).mockResolvedValue([]);
      const result = renderFinalize(
        partlySent(["a@example.org"], ["a@example.org"], ["a@example.org"]),
      );
      await act(async () => {
        await result.current.finalize({ skipInvites: false });
      });

      expect(updatePublishedRule).toHaveBeenCalledWith(
        "new-rule-id",
        expect.objectContaining({ title: "Published title" }),
      );
      expect(
        vi.mocked(updatePublishedRule).mock.invocationCallOrder[0],
      ).toBeLessThan(vi.mocked(addRuleStakeholder).mock.invocationCallOrder[0]);
      expect(router.push).toHaveBeenCalledWith(celebrate);
    });

    it("remembers who was invited when the publish gets no answer, then finds the saved Rule", async () => {
      vi.mocked(publishRule).mockResolvedValueOnce({
        ok: false,
        error: "Something went wrong. Check your connection and try again.",
      });
      const first = renderFinalize({
        stakeholderEmails: ["wrong@example.org", "kept@example.org"],
      });
      await act(async () => {
        await first.current.finalize({ skipInvites: false });
      });
      const inviteAttempt = {
        emails: ["wrong@example.org", "kept@example.org"],
        newRule: true,
      };
      expect(updateState).toHaveBeenLastCalledWith({ inviteAttempt });
      expect(first.current.publishBannerTitle).toBe(
        copy.publish.publishBannerTitle,
      );
      expect(first.current.publishBannerMessage).toBe(
        copy.publish.saveUnanswered,
      );

      vi.mocked(publishRule).mockResolvedValueOnce({
        ok: true,
        id: "new-rule-id",
        title: "Published title",
        alreadySaved: true,
      });
      vi.mocked(fetchRuleStakeholders).mockResolvedValue([
        row("wrong@example.org"),
        row("kept@example.org"),
      ]);
      const second = renderFinalize({
        stakeholderEmails: ["kept@example.org", "right@example.org"],
        inviteAttempt,
      });
      await act(async () => {
        await second.current.finalize({ skipInvites: false });
      });

      expect(vi.mocked(deleteRuleStakeholder).mock.calls).toEqual([
        ["new-rule-id", "row-wrong@example.org"],
      ]);
      expect(vi.mocked(addRuleStakeholder).mock.calls).toEqual([
        ["new-rule-id", "right@example.org", ""],
      ]);
      expect(router.push).toHaveBeenCalledWith(celebrate);
    });

    it.each<[string, CheckRuleBeforeSave, number]>([
      ["by the check", async () => ({ outcome: "loggedOut" }), 0],
      ["by the save", ruleIsAsStored, 1],
    ])("asks a person who was logged out to log in instead of publishing a second Rule, told %s", async (_name, checkBeforeSave, sent) => {
      storeSavedRule("An older title");
      vi.mocked(updatePublishedRule).mockResolvedValue({
        ok: false,
        error: "Unauthorized",
        status: 401,
      });
      const result = renderFinalize(
        partlySent(["a@example.org"], ["a@example.org"], ["a@example.org"]),
        null,
        checkBeforeSave,
      );
      await act(async () => {
        await result.current.finalize({ skipInvites: true });
      });

      expect(updatePublishedRule).toHaveBeenCalledTimes(sent);
      expect(publishRule).not.toHaveBeenCalled();
      expect(openLogin).toHaveBeenCalledTimes(1);
    });

    it("never sends or removes anyone when only an edit is saved", async () => {
      const result = renderFinalize({
        editingPublishedRuleId: "new-rule-id",
        stakeholderEmails: ["leftover@example.org"],
      });
      await act(async () => {
        await result.current.finalize();
      });

      expect(updatePublishedRule).toHaveBeenCalledTimes(1);
      expect(fetchRuleStakeholders).not.toHaveBeenCalled();
      expect(addRuleStakeholder).not.toHaveBeenCalled();
      expect(router.push).toHaveBeenCalledWith(
        "/create/completed?ruleId=new-rule-id&saved=1",
      );
    });

    it("sends new invitations for an edited Rule and leaves the account's draft alone", async () => {
      vi.mocked(fetchRuleStakeholders).mockResolvedValue([
        row("reading@example.org", "accepted"),
      ]);
      const result = renderFinalize({
        editingPublishedRuleId: "new-rule-id",
        stakeholderEmails: ["new@example.org"],
      });
      await act(async () => {
        await result.current.finalize({ skipInvites: false });
      });

      expect(updatePublishedRule).toHaveBeenCalledTimes(1);
      expect(vi.mocked(addRuleStakeholder).mock.calls).toEqual([
        ["new-rule-id", "new@example.org", ""],
      ]);
      expect(deleteRuleStakeholder).not.toHaveBeenCalled();
      expect(deleteServerDraft).not.toHaveBeenCalled();
      expect(router.push).toHaveBeenCalledWith(
        "/create/completed?ruleId=new-rule-id",
      );
    });
  });

  describe("when the first save is refused", () => {
    const publishCopy = messages.create.reviewAndComplete.publish;

    async function finishWith(
      answer: Awaited<ReturnType<typeof publishRule>>,
    ) {
      vi.mocked(publishRule).mockResolvedValue(answer);
      const { result } = renderHook(() =>
        useCreateFlowFinalize({
          checkBeforeSave: ruleIsUnchanged,
          state: { stakeholderEmails: ["a@example.org"] } as CreateFlowState,
          router,
          openLogin,
          updateState,
          loginReturnPath: "/create/final-review",
          sessionUser: signedIn,
        }),
      );
      await act(async () => {
        await result.current.finalize({ skipInvites: false });
      });
      expect(router.push).not.toHaveBeenCalled();
      return result.current;
    }

    it.each([
      "You can send up to 300 invitations a day. Ask an organizer if your community needs more.",
      "You can start up to 20 Rules a day. Ask an organizer if your community needs more.",
    ])("shows the limit's own words and that nothing was saved: %s", async (error) => {
      const shown = await finishWith({ ok: false, status: 429, error });
      expect(shown.publishBannerTitle).toBe(publishCopy.notSavedTitle);
      expect(shown.publishBannerMessage).toBe(error);
      expect(updateState).not.toHaveBeenCalledWith(
        expect.objectContaining({ inviteAttempt: expect.anything() }),
      );
    });

    it("names no button when invitations have to wait a minute", async () => {
      const shown = await finishWith({
        ok: false,
        status: 429,
        error: "Too many requests",
        retryAfterMs: 30_000,
      });
      expect(shown.publishBannerTitle).toBe(publishCopy.notSavedTitle);
      expect(shown.publishBannerMessage).toBe("Wait a minute and try again.");
    });

    it.each([
      [500, "changesNotSaved"],
      [502, "saveUnanswered"],
      [504, "saveUnanswered"],
      [413, "genericPublishFailed"],
    ] as const)("shows no server text for a %s", async (status, key) => {
      const shown = await finishWith({
        ok: false,
        status,
        error: "Database unavailable",
      });
      expect(shown.publishBannerMessage).toBe(publishCopy[key]);
    });

    it.each([
      ["a new Rule", {}],
      [
        "a change to a finished Rule",
        { editingPublishedRuleId: "rule-1", cardsKeepingStoredWords: {} },
      ],
    ])("names the agreement whose file is gone: %s", async (_name, editing) => {
      const address = "/api/uploads/22222222-2222-4222-8222-222222222222";
      vi.mocked(buildPublishPayload).mockReturnValueOnce({
        ok: true,
        title: "Juniper Street Food Share",
        document: {
          methodSelections: {
            membership: [{ id: "own", label: "Shared shelf" }],
          },
          customMethodCardFieldBlocksById: { own: [{ assetUrl: address }] },
        },
      });
      const refused = {
        ok: false as const,
        status: 422,
        error: "x",
        missingFiles: [address],
      };
      vi.mocked(publishRule).mockResolvedValue(refused);
      vi.mocked(updatePublishedRule).mockResolvedValue(refused);
      const { result } = renderHook(() =>
        useCreateFlowFinalize({
          checkBeforeSave: ruleIsUnchanged,
          state: {
            ...editing,
            stakeholderEmails: ["rosa@example.org"],
          } as CreateFlowState,
          router,
          openLogin,
          updateState,
          loginReturnPath: "/create/final-review",
          sessionUser: signedIn,
        }),
      );
      await act(async () => {
        await result.current.finalize({ skipInvites: false });
      });

      expect(result.current.publishBannerTitle).toBe(
        publishCopy.publishBannerTitle,
      );
      expect(result.current.publishBannerMessage).toBe(
        "A file in Shared shelf is no longer here. Add it again.",
      );
      expect(result.current.isPublishing).toBe(false);
      expect(router.push).not.toHaveBeenCalled();
      // Nothing but the note of which answers this press sent.
      expect(
        updateState.mock.calls.flatMap(([patch]) => Object.keys(patch)),
      ).toEqual("editingPublishedRuleId" in editing ? [] : ["lastFinish"]);
      expect(addRuleStakeholder).not.toHaveBeenCalled();
      expect(deleteServerDraft).not.toHaveBeenCalled();
      expect(writeLastPublishedRule).not.toHaveBeenCalled();
    });
  });

  describe("when the answer comes after the person went on", () => {
    const copy = messages.create.reviewAndComplete.publish;
    const pressed: CreateFlowState = {
      title: "Juniper Street Food Share",
      communityContext: "We share meals.",
      stakeholderEmails: ["rosa@example.org"],
      serverDraftRevision: savedAt,
    };
    const changed = { ...pressed, communityContext: "We share tools." };
    const saved = {
      ok: true,
      id: "new-rule-id",
      title: "Juniper Street Food Share",
    } as const;

    function press(state: CreateFlowState = pressed) {
      let answer!: (_result: Awaited<ReturnType<typeof publishRule>>) => void;
      vi.mocked(publishRule).mockReturnValue(
        new Promise((resolve) => {
          answer = resolve;
        }),
      );
      const view = renderHook(
        ({ state }) =>
          useCreateFlowFinalize({
            checkBeforeSave: ruleIsUnchanged,
            state,
            router,
            openLogin,
            updateState,
            loginReturnPath: "/create/final-review",
            sessionUser: signedIn,
            onPublished,
          }),
        { initialProps: { state } },
      );
      let done!: Promise<void>;
      act(() => {
        done = view.result.current.finalize({ skipInvites: false });
      });
      return {
        ...view,
        answerWith: async (result: Awaited<ReturnType<typeof publishRule>>) => {
          await act(async () => {
            answer(result);
            await done;
          });
        },
      };
    }

    const inBrowser = () =>
      JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "null");

    beforeEach(() => localStorage.clear());

    it("tells the server which answers it finishes before asking it to", async () => {
      const { answerWith } = press();
      await vi.waitFor(() => expect(publishRule).toHaveBeenCalled());
      const answers = answersVersion(pressed);
      expect(updateState).toHaveBeenCalledWith({ lastFinish: answers });
      expect(vi.mocked(publishRule).mock.calls[0]?.[0].draft).toEqual({
        revision: savedAt,
        answers,
      });
      await answerWith(saved);
      expect(onPublished).toHaveBeenCalledTimes(1);
    });

    it("keeps answers changed in the meantime on the page and says so", async () => {
      keepWordsOf(undefined);
      const { result, rerender, answerWith } = press();
      rerender({ state: changed });
      await answerWith(saved);

      expect(ownersOfKeptWords()).toEqual(["draft"]);
      expect(vi.mocked(deleteServerDraft).mock.calls).toEqual([
        [savedAt, signedIn.id],
      ]);
      expect(onPublished).not.toHaveBeenCalled();
      expect(router.push).not.toHaveBeenCalled();
      expect(result.current.isPublishing).toBe(false);
      expect(result.current.publishBannerTitle).toBe(
        copy.savedWithoutChangesTitle,
      );
      expect(result.current.publishBannerMessage).toBe(
        copy.savedWithoutChanges,
      );
    });

    it("does not call another step or another save a change", async () => {
      const { rerender, answerWith } = press();
      rerender({
        state: {
          ...pressed,
          currentStep: "final-review",
          serverDraftRevision: "2026-01-03T00:00:00.000Z",
          lastFinish: answersVersion(pressed),
        },
      });
      await answerWith(saved);

      expect(onPublished).toHaveBeenCalledTimes(1);
      expect(router.push).toHaveBeenCalledTimes(1);
    });

    it.each([
      ["the first answer", { ...saved, failedEmails: ["rosa@example.org"] }],
      ["an answer that it was saved already", { ...saved, alreadySaved: true }],
    ])(
      "does not tie changed answers to the saved Rule after failed mails: %s",
      async (_name, answer) => {
        vi.mocked(fetchRuleStakeholders).mockResolvedValue([]);
        vi.mocked(addRuleStakeholder).mockResolvedValue(MAIL_REFUSED);
        const { result, rerender, answerWith } = press();
        rerender({ state: changed });
        await answerWith(answer);

        expect(updateState).not.toHaveBeenCalledWith(
          expect.objectContaining({ editingPublishedRuleId: "new-rule-id" }),
        );
        expect(result.current.isPublishing).toBe(false);
        expect(result.current.publishBannerMessage).toBe(
          copy.savedWithoutChangesInvites,
        );
      },
    );

    it("records no invitations for changed answers when nobody knows if it saved", async () => {
      const { result, rerender, answerWith } = press();
      rerender({ state: changed });
      await answerWith({ ok: false, error: "No connection" });

      expect(updateState).not.toHaveBeenCalledWith(
        expect.objectContaining({ inviteAttempt: expect.anything() }),
      );
      expect(result.current.publishBannerMessage).toBe(copy.saveUnanswered);
    });

    it("clears the finished answers from the browser after the person left", async () => {
      localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(pressed));
      keepWordsOf(undefined, "rule-1");
      const { unmount, answerWith } = press();
      unmount();
      await answerWith(saved);

      expect(inBrowser()).toBeNull();
      expect(ownersOfKeptWords()).toEqual(["rule-1"]);
      expect(onPublished).not.toHaveBeenCalled();
      expect(router.push).not.toHaveBeenCalled();
    });

    it("leaves newer answers in the browser after the person left", async () => {
      localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(changed));
      keepWordsOf(undefined);
      const { unmount, answerWith } = press();
      unmount();
      await answerWith(saved);

      expect(inBrowser()).toMatchObject({ communityContext: "We share tools." });
      expect(ownersOfKeptWords()).toEqual(["draft"]);
      expect(router.push).not.toHaveBeenCalled();
    });

    describe("and the logo's file was gone", () => {
      const GONE = "/api/uploads/gone";
      const withLogo = {
        ...pressed,
        communityAvatarUrl: GONE,
        communityAvatarFileName: "oak.png",
      };
      const withoutLogo = {
        communityAvatarUrl: undefined,
        communityAvatarFileName: undefined,
      };
      const document = { sections: [] };
      const savedVersion = publishedRuleVersion({
        title: "Published title",
        summary: "Published summary",
        document,
      });
      const leftOut = { ...saved, logoRemoved: true } as const;
      const mailFailed = { ...leftOut, failedEmails: ["rosa@example.org"] };

      beforeEach(() => {
        vi.mocked(buildPublishPayload).mockReturnValueOnce({
          ok: true,
          title: "Published title",
          summary: "Published summary",
          document: { ...document, communityAvatarUrl: GONE },
        });
      });

      it("keeps the Rule here as it was saved, and goes on", async () => {
        const { answerWith } = press(withLogo);
        await answerWith(leftOut);
        expect(writeLastPublishedRule).toHaveBeenCalledWith(
          expect.objectContaining({ document }),
        );
        expect(onPublished).toHaveBeenCalledTimes(1);
        expect(router.push).toHaveBeenCalledTimes(1);
      });

      it("takes it out of answers that stay on the page after failed mails", async () => {
        const { answerWith } = press(withLogo);
        await answerWith(mailFailed);
        expect(updateState).toHaveBeenCalledWith(
          expect.objectContaining({
            ...withoutLogo,
            editingPublishedRuleId: "new-rule-id",
            editingRuleVersion: savedVersion,
          }),
        );
      });

      it("does the same when the Rule was saved already", async () => {
        vi.mocked(fetchRuleStakeholders).mockResolvedValue([]);
        vi.mocked(addRuleStakeholder).mockResolvedValue(MAIL_REFUSED);
        const { answerWith } = press(withLogo);
        await answerWith({ ...leftOut, alreadySaved: true });
        expect(updateState).toHaveBeenCalledWith(
          expect.objectContaining({
            ...withoutLogo,
            editingRuleVersion: savedVersion,
          }),
        );
      });

      /** The page shows what the save changed before the draft is deleted. */
      function pressOnEditedRule() {
        const editing: CreateFlowState = {
          ...withLogo,
          stakeholderEmails: [],
          editingPublishedRuleId: "existing-id",
          cardsKeepingStoredWords: {},
        };
        let state = editing;
        let answer!: (
          _result: Awaited<ReturnType<typeof updatePublishedRule>>,
        ) => void;
        vi.mocked(updatePublishedRule).mockReturnValue(
          new Promise((resolve) => {
            answer = resolve;
          }),
        );
        const view = renderHook(
          (props: { state: CreateFlowState }) =>
            useCreateFlowFinalize({
              checkBeforeSave: ruleIsUnchanged,
              state: props.state,
              router,
              openLogin,
              updateState,
              loginReturnPath: "/create/edit-rule",
              sessionUser: signedIn,
              onPublished,
            }),
          { initialProps: { state } },
        );
        const change = (patch: Partial<CreateFlowState>) => {
          state = { ...state, ...patch };
          view.rerender({ state });
        };
        updateState.mockImplementation(change);
        let done!: Promise<void>;
        act(() => {
          done = view.result.current.finalize();
        });
        return {
          change,
          now: () => state,
          answered: async () => {
            let deleted!: (_ok: boolean) => void;
            vi.mocked(deleteServerDraft).mockReturnValue(
              new Promise((resolve) => {
                deleted = resolve;
              }),
            );
            await act(async () => {
              answer({ ok: true, logoRemoved: true });
              await vi.waitFor(() =>
                expect(deleteServerDraft).toHaveBeenCalled(),
              );
            });
            await act(async () => {
              deleted(true);
              await done;
            });
          },
        };
      }

      it("takes it out of an edited Rule's answers, which is no change of the person's", async () => {
        const { answered, now } = pressOnEditedRule();
        await answered();
        expect(now()).toMatchObject({
          ...withoutLogo,
          editingRuleVersion: savedVersion,
        });
        expect(writeLastPublishedRule).toHaveBeenCalledWith(
          expect.objectContaining({ document }),
        );
        expect(onPublished).toHaveBeenCalledTimes(1);
      });

      it("keeps another logo picked for an edited Rule meanwhile", async () => {
        const { answered, change, now } = pressOnEditedRule();
        change({ communityAvatarUrl: "/api/uploads/new" });
        await answered();
        expect(now().communityAvatarUrl).toBe("/api/uploads/new");
        expect(onPublished).not.toHaveBeenCalled();
      });

      it.each([
        ["with the logo", withLogo],
        ["without it", { ...withLogo, ...withoutLogo }],
      ])(
        "clears the finished answers after the person left, stored %s",
        async (_how, stored) => {
          localStorage.setItem(
            CREATE_FLOW_ANONYMOUS_KEY,
            JSON.stringify(stored),
          );
          const { unmount, answerWith } = press(withLogo);
          unmount();
          await answerWith(leftOut);
          expect(inBrowser()).toBeNull();
        },
      );
    });

    it("opens no login after the person left", async () => {
      const { unmount, answerWith } = press();
      unmount();
      await answerWith({ ok: false, status: 401, error: "Unauthorized" });

      expect(openLogin).not.toHaveBeenCalled();
    });
  });
});
