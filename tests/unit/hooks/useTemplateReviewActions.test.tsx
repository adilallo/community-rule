import { renderHook, act } from "@testing-library/react";
import { afterEach, describe, it, expect, vi, beforeEach } from "vitest";
import type { CreateFlowState } from "../../../app/(app)/create/types";
import { useTemplateReviewActions } from "../../../app/(app)/create/hooks/useTemplateReviewActions";
import {
  isAccountDraftUnread,
  markAccountDraftUnread,
} from "../../../app/(app)/create/utils/unreadAccountDraft";
import {
  deleteServerDraft,
  fetchAuthSession,
  loadServerDraft,
} from "../../../lib/create/api";
import { loadTemplateReviewBySlug } from "../../../lib/create/loadTemplateReviewBySlug";
import type { CommunityPlace } from "../../../lib/create/communityPlace";
import { BOULDER_COLORADO, LEEDS } from "../../fixtures/places";
import {
  keepWordsOf,
  keepWordsSavedFor,
  ownersOfKeptWords,
} from "../../utils/keptWords";

vi.mock("../../../lib/create/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../lib/create/api")>()),
  loadServerDraft: vi.fn(),
  deleteServerDraft: vi.fn(),
  fetchAuthSession: vi.fn(),
}));

vi.mock("../../../lib/create/loadTemplateReviewBySlug", () => ({
  loadTemplateReviewBySlug: vi.fn(),
}));

const savedPlace = (place: CommunityPlace | null) =>
  place ? { communityLocation: place.label, communityPlace: place } : {};

const templateBody = {
  sections: [
    {
      categoryName: "Communication",
      entries: [{ title: "Signal" }],
    },
  ],
};

const loadedTemplate = {
  ok: true as const,
  template: {
    id: "t1",
    slug: "mutual-aid-mondays",
    title: "Mutual Aid Mondays",
    category: null,
    description: null,
    body: templateBody,
    sortOrder: 0,
    featured: false,
  },
};

describe("useTemplateReviewActions", () => {
  const router = { push: vi.fn() };
  const markCreateFlowInteraction = vi.fn();
  const requestConfirm = vi.fn();
  let applied: CreateFlowState | undefined;
  let onPage: CreateFlowState;
  const replaceState = vi.fn(
    (updater: (_prev: CreateFlowState) => CreateFlowState) => {
      applied = updater(onPage);
    },
  );

  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
    vi.mocked(loadServerDraft).mockReset();
    vi.mocked(deleteServerDraft).mockReset();
    vi.mocked(loadTemplateReviewBySlug).mockReset();
    vi.mocked(loadTemplateReviewBySlug).mockResolvedValue(loadedTemplate);
    router.push.mockReset();
    markCreateFlowInteraction.mockReset();
    requestConfirm.mockReset();
    requestConfirm.mockResolvedValue(true);
    replaceState.mockClear();
    applied = undefined;
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  function renderActions(
    state: CreateFlowState,
    fromCreateWizard = false,
    userId: string | null = null,
    draftRead = true,
  ) {
    onPage = state;
    return renderHook(
      (props: { state: CreateFlowState; draftRead: boolean }) =>
        useTemplateReviewActions({
          pathname: "/create/review-template/mutual-aid-mondays",
          replaceState,
          router,
          fromCreateWizard,
          user: userId ? { id: userId, email: "fern@example.org" } : null,
          requestConfirm,
          markCreateFlowInteraction,
          ...props,
        }),
      { initialProps: { state, draftRead } },
    );
  }

  it("Customize opens the dialog and does not route until Continue", async () => {
    const { result } = renderActions({});

    await act(async () => {
      await result.current.handleCustomize();
    });

    expect(markCreateFlowInteraction).toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
    expect(result.current.customizeDialog).toEqual(
      expect.objectContaining({
        slug: "mutual-aid-mondays",
        templateTitle: "Mutual Aid Mondays",
      }),
    );
  });

  it("Customize Continue prefills agreements, keeps the community's answers, and walks the libraries", async () => {
    const { result } = renderActions({
      setupTraits: { employer: true },
      communityAvatarUrl: "/old.png",
    });

    await act(async () => {
      await result.current.handleCustomize();
    });
    act(() => {
      result.current.confirmCustomizeDialog({
        title: "Neighborhood",
        communityContext: "We meet weekly",
        communityLocation: "Oakland",
      });
    });

    expect(router.push).toHaveBeenCalledWith("/create/core-values");
    expect(applied?.title).toBe("Neighborhood");
    expect(applied?.communityContext).toBe("We meet weekly");
    expect(applied?.communityLocation).toBe("Oakland");
    expect(applied?.communityAvatarUrl).toBe("/old.png");
    expect(applied?.setupTraits).toEqual({ employer: true });
    expect(applied?.pendingTemplateAction).toEqual({
      slug: "mutual-aid-mondays",
      mode: "customize",
    });
    expect(applied?.templateReviewBackSlug).toBe("mutual-aid-mondays");
  });

  it.each([
    { how: "picked in the dialog", before: null, picked: LEEDS, after: LEEDS },
    {
      how: "from the draft, untouched",
      before: BOULDER_COLORADO,
      picked: BOULDER_COLORADO,
      after: BOULDER_COLORADO,
    },
  ])("Customize Continue takes the listed place along, $how", async (c) => {
    const { result } = renderActions(savedPlace(c.before));
    await act(async () => {
      await result.current.handleCustomize();
    });
    act(() => {
      result.current.confirmCustomizeDialog({
        title: "Neighborhood",
        communityContext: "",
        ...savedPlace(c.picked),
      });
    });
    expect(applied).toMatchObject(savedPlace(c.after));
  });

  it("Customize Continue drops the listed place for words the person wrote", async () => {
    const { result } = renderActions({});
    await act(async () => {
      await result.current.handleCustomize();
    });
    act(() => {
      result.current.confirmCustomizeDialog({
        title: "Neighborhood",
        communityContext: "",
        communityLocation: "Front Range",
        communityPlace: LEEDS,
      });
    });
    expect(applied?.communityLocation).toBe("Front Range");
    expect(applied?.communityPlace).toBeUndefined();
  });

  it("direct Use without changes keeps the community's answers and replaces the agreements", async () => {
    const { result } = renderActions({
      title: "Neighborhood",
      communityAvatarUrl: "/old.png",
      setupTraits: { employer: true },
      selectedConflictManagementIds: ["mediation"],
    });

    await act(async () => {
      await result.current.handleUseWithoutChanges();
    });

    expect(router.push).toHaveBeenCalledWith("/create/community-name");
    expect(applied).toMatchObject({
      title: "Neighborhood",
      communityAvatarUrl: "/old.png",
      setupTraits: { employer: true },
      selectedCommunicationMethodIds: ["signal"],
      pendingTemplateAction: {
        slug: "mutual-aid-mondays",
        mode: "useWithoutChanges",
      },
    });
    expect(applied?.selectedConflictManagementIds ?? []).toEqual([]);
    expect(applied?.templateReviewEntryFromCreateFlow).toBeUndefined();
  });

  it("in-flow Use without changes keeps the community name, photo, and pins the template path", async () => {
    const { result } = renderActions(
      {
        title: "Neighborhood",
        communityContext: "We meet weekly",
        communityLocation: "Oakland",
        communityAvatarUrl: "/api/uploads/logo",
      },
      true,
    );

    await act(async () => {
      await result.current.handleUseWithoutChanges();
    });

    expect(router.push).toHaveBeenCalledWith("/create/community-name");
    expect(applied?.title).toBe("Neighborhood");
    expect(applied?.communityContext).toBe("We meet weekly");
    expect(applied?.communityLocation).toBe("Oakland");
    expect(applied?.communityAvatarUrl).toBe("/api/uploads/logo");
    expect(applied?.setupTraits).toBeUndefined();
    expect(applied?.pendingTemplateAction).toEqual({
      slug: "mutual-aid-mondays",
      mode: "useWithoutChanges",
    });
    expect(applied?.templateReviewBackSlug).toBe("mutual-aid-mondays");
  });

  it("in-flow Use without changes keeps kind, size, maturity, and setup flags", async () => {
    const { result } = renderActions(
      {
        title: "Neighborhood",
        communityContext: "We meet weekly",
        selectedOrganizationTypeIds: ["housing"],
        selectedMaturityIds: ["forming"],
        selectedCommunitySizeIds: ["thirteenToOneHundred"],
        setupTraits: { employer: true },
      },
      true,
    );

    await act(async () => {
      await result.current.handleUseWithoutChanges();
    });

    expect(applied?.selectedOrganizationTypeIds).toEqual(["housing"]);
    expect(applied?.selectedMaturityIds).toEqual(["forming"]);
    expect(applied?.selectedCommunitySizeIds).toEqual(["thirteenToOneHundred"]);
    expect(applied?.setupTraits).toEqual({ employer: true });
  });

  describe("when the account's draft fills the page during a question", () => {
    const picked: CreateFlowState = {
      selectedCommunitySizeIds: ["thirteenToOneHundred"],
    };
    const filled: CreateFlowState = {
      ...picked,
      title: "Neighborhood",
      communityContext: "We meet weekly",
      selectedMaturityIds: ["forming"],
    };

    it("Use without changes keeps the community answers from both", async () => {
      requestConfirm.mockImplementationOnce(async () => {
        onPage = filled;
        return true;
      });
      const { result } = renderActions(picked, true);

      await act(async () => {
        await result.current.handleUseWithoutChanges();
      });

      expect(applied).toMatchObject(filled);
    });

    it("Customize keeps the setup answers from both", async () => {
      const { result } = renderActions(picked, true);
      await act(async () => {
        await result.current.handleCustomize();
      });
      onPage = filled;
      act(() => {
        result.current.confirmCustomizeDialog({
          title: "Oak Court",
          communityContext: "",
          communityLocation: "",
        });
      });

      expect(applied).toMatchObject({
        ...picked,
        title: "Oak Court",
        selectedMaturityIds: ["forming"],
      });
    });
  });

  it("asks before replacing a draft in progress", async () => {
    requestConfirm.mockResolvedValueOnce(false);
    const { result } = renderActions({ title: "Juniper Street Tenants" });

    await act(async () => {
      await result.current.handleUseWithoutChanges();
    });

    expect(requestConfirm).toHaveBeenCalledWith({
      title: "Replace the agreements in your draft?",
      description:
        "The agreements you picked will be deleted and cannot be brought back. Your community’s name and answers are kept.",
      proceedText: "Use without changes",
      cancelText: "Keep my draft",
      keepFirst: true,
    });
    expect(router.push).not.toHaveBeenCalled();
    expect(replaceState).not.toHaveBeenCalled();
  });

  it("names Customize on its own question", async () => {
    requestConfirm.mockResolvedValueOnce(false);
    const { result } = renderActions({ title: "Juniper Street Tenants" });

    await act(async () => {
      await result.current.handleCustomize();
    });

    expect(requestConfirm).toHaveBeenCalledWith(
      expect.objectContaining({ proceedText: "Customize" }),
    );
    expect(result.current.customizeDialog).toBeNull();
  });

  it.each<[string, CreateFlowState]>([
    ["nothing", {}],
    ["empty lists", { selectedCoreValueIds: [], title: " " }],
    ["only the page's color", { previewSurfaceColor: "#abcdef" }],
    ["only the way in", { templateReviewEntryFromCreateFlow: true }],
  ])("does not ask when the draft holds %s", async (_name, state) => {
    window.localStorage.setItem("create-flow-anonymous", JSON.stringify(state));
    const { result } = renderActions(state);

    await act(async () => {
      await result.current.handleUseWithoutChanges();
    });

    expect(requestConfirm).not.toHaveBeenCalled();
    expect(router.push).toHaveBeenCalledWith("/create/community-name");
  });

  it("runs a press from before the draft was read once it is", async () => {
    const { result, rerender } = renderActions({}, false, null, false);
    await act(async () => {
      await result.current.handleUseWithoutChanges();
    });
    expect(loadTemplateReviewBySlug).not.toHaveBeenCalled();

    requestConfirm.mockResolvedValueOnce(false);
    await act(async () => {
      rerender({ state: { title: "Juniper Street Tenants" }, draftRead: true });
    });

    expect(requestConfirm).toHaveBeenCalledTimes(1);
    expect(router.push).not.toHaveBeenCalled();
  });

  describe("signed in", () => {
    const accountDraft: CreateFlowState = {
      title: "Juniper Street Tenants",
      communityContext: "We share a boiler",
      selectedConflictManagementIds: ["mediation"],
      serverDraftRevision: "2026-12-01T00:00:00.000Z",
    };

    it("asks about the account's draft, then keeps its answers and version", async () => {
      vi.mocked(loadServerDraft).mockResolvedValue({
        ok: true,
        draft: accountDraft,
      });
      const { result } = renderActions({}, false, "u1");

      await act(async () => {
        await result.current.handleUseWithoutChanges();
      });

      expect(loadServerDraft).toHaveBeenCalledWith("u1");
      expect(requestConfirm).toHaveBeenCalledTimes(1);
      expect(applied).toMatchObject({
        title: "Juniper Street Tenants",
        communityContext: "We share a boiler",
        serverDraftRevision: "2026-12-01T00:00:00.000Z",
      });
      expect(applied?.selectedConflictManagementIds ?? []).toEqual([]);
      expect(deleteServerDraft).not.toHaveBeenCalled();
    });

    it("Customize opens with the account's answers", async () => {
      vi.mocked(loadServerDraft).mockResolvedValue({
        ok: true,
        draft: accountDraft,
      });
      const { result } = renderActions({}, false, "u1");

      await act(async () => {
        await result.current.handleCustomize();
      });

      expect(result.current.customizeDialog?.initial).toEqual({
        title: "Juniper Street Tenants",
        communityContext: "We share a boiler",
        hasLogo: false,
      });
    });

    it("lays answers given on the page over an account draft nobody has read", async () => {
      markAccountDraftUnread("u1");
      vi.mocked(loadServerDraft).mockResolvedValue({
        ok: true,
        draft: accountDraft,
      });
      const { result } = renderActions({ title: "Oak Court" }, false, "u1");

      await act(async () => {
        await result.current.handleUseWithoutChanges();
      });

      expect(applied).toMatchObject({
        title: "Oak Court",
        communityContext: "We share a boiler",
      });
      expect(isAccountDraftUnread("u1")).toBe(false);
    });

    it("does not mix a finished Rule being edited into the account's draft", async () => {
      vi.mocked(loadServerDraft).mockResolvedValue({
        ok: true,
        draft: accountDraft,
      });
      const { result } = renderActions(
        {
          title: "Finished",
          communityLocation: "Oakland",
          editingPublishedRuleId: "r1",
        },
        false,
        "u1",
      );

      await act(async () => {
        await result.current.handleUseWithoutChanges();
      });

      expect(applied?.title).toBe("Juniper Street Tenants");
      expect(applied?.communityLocation).toBeUndefined();
      expect(applied?.editingPublishedRuleId).toBeUndefined();
    });

    it("opens the template and leaves an account draft alone that could not be read", async () => {
      vi.mocked(loadServerDraft).mockResolvedValue({ ok: false });
      const { result } = renderActions({}, false, "u1");

      await act(async () => {
        await result.current.handleUseWithoutChanges();
      });

      expect(requestConfirm).not.toHaveBeenCalled();
      expect(router.push).toHaveBeenCalledWith("/create/community-name");
      expect(isAccountDraftUnread("u1")).toBe(true);
      expect(deleteServerDraft).not.toHaveBeenCalled();
    });

    it("forgets the words kept on the agreements it replaces", async () => {
      keepWordsOf(undefined, "rule-1", "rule-2");
      keepWordsSavedFor("u1");
      const before = ownersOfKeptWords();
      const { result } = renderActions({
        title: "Oak Court",
        editingPublishedRuleId: "rule-1",
      });

      requestConfirm.mockResolvedValueOnce(false);
      await act(async () => {
        await result.current.handleUseWithoutChanges();
      });
      expect(ownersOfKeptWords()).toEqual(before);

      await act(async () => {
        await result.current.handleUseWithoutChanges();
      });
      expect(ownersOfKeptWords()).toEqual(["rule-2", "saved for u1"]);
    });

    it.each([
      ["go with the agreements of that draft", "u1", ["rule-1"]],
      [
        "stay when another person is logged in by then",
        "u2",
        ["rule-1", "saved for u1"],
      ],
    ])(
      "words that wait for the account's draft %s",
      async (_name, id, owners) => {
        vi.mocked(loadServerDraft).mockResolvedValue({
          ok: true,
          draft: accountDraft,
        });
        vi.mocked(fetchAuthSession).mockResolvedValue({
          user: { id, email: "fern@example.org" },
        });
        keepWordsOf("rule-1");
        keepWordsSavedFor("u1");
        const { result } = renderActions({}, false, "u1");
        await act(async () => {
          await result.current.handleUseWithoutChanges();
        });

        expect(router.push).toHaveBeenCalled();
        expect(ownersOfKeptWords()).toEqual(owners);
      },
    );

    it("does not ask when the account has no draft", async () => {
      vi.mocked(loadServerDraft).mockResolvedValue({ ok: true, draft: null });
      const { result } = renderActions({}, false, "u1");

      await act(async () => {
        await result.current.handleUseWithoutChanges();
      });

      expect(requestConfirm).not.toHaveBeenCalled();
      expect(router.push).toHaveBeenCalled();
    });
  });
});
