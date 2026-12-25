import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { CreateFlowState } from "../../../app/(app)/create/types";
import { useCreateFlowFinalize } from "../../../app/(app)/create/hooks/useCreateFlowFinalize";
import {
  deleteServerDraft,
  fetchRuleStakeholders,
  publishRule,
  resendRuleStakeholderInvite,
  updatePublishedRule,
} from "../../../lib/create/api";
import { buildPublishPayload } from "../../../lib/create/buildPublishPayload";
import { stateWithPendingCommunityAvatar } from "../../../lib/create/flushPendingCommunityAvatar";
import messages from "../../../messages/en/index";
import {
  CREATE_FLOW_LAST_PUBLISHED_KEY,
  writeLastPublishedRule,
} from "../../../lib/create/lastPublishedRule";
import {
  clearAccountDraftUnread,
  markAccountDraftUnread,
} from "../../../app/(app)/create/utils/unreadAccountDraft";
import { emptyRuleAgreement } from "../../../lib/ruleAgreement";
import { CREATE_FLOW_PENDING_KEEP_RULE_LOGIN_KEY } from "../../../lib/create/pendingKeepRuleLogin";
import {
  CREATE_FLOW_COMPLETED_CELEBRATE_QUERY,
  CREATE_FLOW_COMPLETED_CELEBRATE_VALUE,
} from "../../../app/(app)/create/utils/flowSteps";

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
  deleteServerDraft: vi.fn(),
  fetchRuleStakeholders: vi.fn(),
  resendRuleStakeholderInvite: vi.fn(),
}));

vi.mock("../../../lib/create/flushPendingCommunityAvatar", () => ({
  stateWithPendingCommunityAvatar: vi.fn(async (state: CreateFlowState) => ({
    ok: true as const,
    state,
  })),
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
const signedIn = { id: "user-1", email: "owner@example.com" };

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
    vi.mocked(resendRuleStakeholderInvite).mockReset();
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
        state: emptyState,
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
    expect(deleteServerDraft).toHaveBeenCalledTimes(1);
    expect(updateState).toHaveBeenCalledWith({
      editingPublishedRuleId: undefined,
    });
    expect(onPublished).not.toHaveBeenCalled();
  });

  it("clears the in-progress draft after a successful first publish", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "new-rule-id",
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
        state: {
          ...emptyState,
          editingPublishedRuleId: "existing-id",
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

  it("leaves a saved draft that was never shown here on the account", async () => {
    markAccountDraftUnread(signedIn.id);
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "new-rule-id",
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
        onPublished,
      }),
    );
    await act(async () => {
      await result.current.finalize();
    });
    clearAccountDraftUnread();

    expect(onPublished).toHaveBeenCalledTimes(1);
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
        state: emptyState,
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

    expect(publishRule).toHaveBeenCalledWith({
      title: "Published title",
      summary: "Published summary",
      document: {},
    });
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

    expect(publishRule).toHaveBeenCalledWith({
      title: "Published title",
      summary: "Published summary",
      document: { communityAvatarUrl: "/api/uploads/guest-logo" },
    });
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

  it("hints to claim later when a guest publishes without stakeholder emails", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "guest-rule-id",
      title: "Published title",
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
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

    expect(publishRule).toHaveBeenCalledWith({
      title: "Published title",
      summary: "Published summary",
      document: {},
    });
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
    );
  });

  it("omits stakeholder emails when skipInvites is set", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: true,
      id: "new-rule-id",
      title: "Published title",
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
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
      await result.current.finalize({ skipInvites: true });
    });

    expect(publishRule).toHaveBeenCalledWith({
      title: "Published title",
      summary: "Published summary",
      document: {},
    });
  });

  it("uses the send-failed banner when invitations do not send", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: false,
      status: 500,
      error: "mail failed",
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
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

    expect(result.current.publishBannerTitle).toBe(
      "One invitation did not send",
    );
    expect(result.current.publishBannerMessage).toBe(
      "Check invitee@example.com and send again.",
    );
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
      failedInviteEmails: ["a@example.com", "b@example.com"],
    });
    expect(result.current.publishBannerTitle).toBe(
      "Two invitations did not send",
    );
    expect(result.current.publishBannerMessage).toBe(
      "Check a@example.com and b@example.com and send again.",
    );
  });

  it("resends mail to failed addresses when Send invitations is retried", async () => {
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
    vi.mocked(resendRuleStakeholderInvite).mockResolvedValue({ ok: true });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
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
    expect(resendRuleStakeholderInvite).toHaveBeenCalledWith(
      "new-rule-id",
      "s-a",
    );
    expect(resendRuleStakeholderInvite).toHaveBeenCalledWith(
      "new-rule-id",
      "s-b",
    );
    expect(updateState).toHaveBeenCalledWith({
      editingPublishedRuleId: undefined,
      failedInviteEmails: [],
    });
    expect(router.push).toHaveBeenCalledWith(
      `/create/completed?${CREATE_FLOW_COMPLETED_CELEBRATE_QUERY}=${CREATE_FLOW_COMPLETED_CELEBRATE_VALUE}`,
    );
  });

  it("keeps the send-failed banner when a retry still cannot send", async () => {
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
    vi.mocked(resendRuleStakeholderInvite).mockImplementation(
      async (_ruleId, stakeholderId) =>
        stakeholderId === "s-a"
          ? { ok: true }
          : { ok: false, error: "mail failed", status: 502 },
    );

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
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
    expect(resendRuleStakeholderInvite).toHaveBeenCalledTimes(2);
    expect(updateState).toHaveBeenCalledWith({
      failedInviteEmails: ["b@example.com"],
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
        state: {
          ...emptyState,
          editingPublishedRuleId: "  existing-id  ",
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
      "/create/completed?ruleId=existing-id",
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

  it("keeps recorded agreement and finish date when an edit rewrites the snapshot", async () => {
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
    vi.mocked(updatePublishedRule).mockResolvedValue({ ok: true });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        state: {
          ...emptyState,
          editingPublishedRuleId: "existing-id",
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
      },
      ownerEmail: "owner@example.com",
    });
  });

  it("PATCHes when a guest finishes an edit of a rule this browser published", async () => {
    vi.mocked(updatePublishedRule).mockResolvedValue({ ok: true });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        state: {
          ...emptyState,
          editingPublishedRuleId: "guest-rule-1",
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
      "/create/completed?ruleId=guest-rule-1",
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
        state: {
          ...emptyState,
          editingPublishedRuleId: "stale-rule",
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

  it("does not publish a second rule when a guest update fails on the server", async () => {
    vi.mocked(updatePublishedRule).mockResolvedValue({
      ok: false,
      error: "Database unavailable",
      status: 500,
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
        state: {
          ...emptyState,
          editingPublishedRuleId: "guest-rule-1",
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
    expect(result.current.publishBannerMessage).toBe("Database unavailable");
  });

  it("opens keepRule login when a guest publish is unauthorized", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: false,
      error: "Unauthorized",
      status: 401,
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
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

  it("tells a guest how long to wait when anonymous publish is limited", async () => {
    vi.mocked(publishRule).mockResolvedValue({
      ok: false,
      error: "Too many requests",
      status: 429,
      retryAfterMs: 12_000,
    });

    const { result } = renderHook(() =>
      useCreateFlowFinalize({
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
      messages.create.reviewAndComplete.publish.publishBannerTitle,
    );
    expect(result.current.publishBannerMessage).toBe(
      messages.create.reviewAndComplete.publish.anonymousRateLimited,
    );
    expect(router.push).not.toHaveBeenCalled();
  });
});
