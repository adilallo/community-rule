import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AsyncConfirmOptions } from "../../app/hooks/useAsyncConfirm";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  CREATE_FLOW_TRANSFER_PENDING_KEY,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import { CORE_VALUE_DETAILS_STORAGE_KEY } from "../../app/(app)/create/utils/coreValueDetailsLocalStorage";
import {
  continueSavedDraftFromProfile,
  continueSavedDraftWouldReplaceBrowserDraft,
  openRuleForInvitesFromProfile,
} from "../../app/(app)/create/utils/continueSavedDraft";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { SHOWN_ACCOUNT_HEADER } from "../../lib/shownAccountHeader";
import messages from "../../messages/en/index";

const clearPendingCommunityAvatarFile = vi.fn();
const forgetFlushedCommunityAvatarUrl = vi.fn();

vi.mock("../../lib/create/pendingCommunityAvatarUpload", () => ({
  clearPendingCommunityAvatarFile: () => clearPendingCommunityAvatarFile(),
  readPendingCommunityAvatarFile: async () => null,
}));

vi.mock("../../lib/create/flushPendingCommunityAvatar", () => ({
  forgetFlushedCommunityAvatarUrl: () => forgetFlushedCommunityAvatarUrl(),
}));

const savedDraft: CreateFlowState = {
  title: "QA S6 Phone Test",
  currentStep: "confirm-stakeholders",
  communityContext: "A phone-test community.",
  coreValueDetailsByChipId: {
    solidarity: { meaning: "We show up.", signals: "" },
  },
};

const browserDraft: CreateFlowState = {
  title: "The CommunityRule Project",
  currentStep: "community-context",
  communityContext: "A different draft in this browser.",
};

describe("continueSavedDraftWouldReplaceBrowserDraft", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("is false when the browser has no draft", () => {
    expect(continueSavedDraftWouldReplaceBrowserDraft(savedDraft)).toBe(false);
  });

  it("is false when the only local write is currentStep", () => {
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({ currentStep: "informational" }),
    );
    expect(continueSavedDraftWouldReplaceBrowserDraft(savedDraft)).toBe(false);
  });

  it("is false when Save and exit left only a step and preview fill", () => {
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({
        currentStep: "final-review",
        previewSurfaceColor: "hsl(12, 50%, 80%)",
      }),
    );
    expect(continueSavedDraftWouldReplaceBrowserDraft(savedDraft)).toBe(false);
  });

  it("is false when the browser already holds the saved draft", () => {
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({
        ...savedDraft,
        currentStep: "informational",
      }),
    );
    expect(continueSavedDraftWouldReplaceBrowserDraft(savedDraft)).toBe(false);
  });

  it("is true when the browser holds a different draft", () => {
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify(browserDraft),
    );
    expect(continueSavedDraftWouldReplaceBrowserDraft(savedDraft)).toBe(true);
  });

  it("is true when leftover core-value details belong to a different draft", () => {
    localStorage.setItem(
      CORE_VALUE_DETAILS_STORAGE_KEY,
      JSON.stringify({
        old: { meaning: "old", signals: "" },
      }),
    );
    expect(continueSavedDraftWouldReplaceBrowserDraft(savedDraft)).toBe(true);
  });
});

describe("continueSavedDraftFromProfile", () => {
  beforeEach(() => {
    localStorage.clear();
    clearPendingCommunityAvatarFile.mockReset();
    forgetFlushedCommunityAvatarUrl.mockReset();
  });

  it("writes the saved draft when the browser is empty", async () => {
    const requestConfirm = vi.fn();
    const applied = await continueSavedDraftFromProfile(
      async () => savedDraft,
      requestConfirm,
    );

    expect(applied).toEqual(savedDraft);
    expect(requestConfirm).not.toHaveBeenCalled();
    expect(
      JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toEqual(savedDraft);
  });

  it("leaves the browser draft unchanged when the person keeps it", async () => {
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify(browserDraft),
    );
    localStorage.setItem(
      CORE_VALUE_DETAILS_STORAGE_KEY,
      JSON.stringify({ old: { meaning: "old", signals: "" } }),
    );
    localStorage.setItem(CREATE_FLOW_TRANSFER_PENDING_KEY, "1");
    const requestConfirm = vi.fn(async (_opts: AsyncConfirmOptions) => false);

    const applied = await continueSavedDraftFromProfile(
      async () => savedDraft,
      requestConfirm,
    );

    expect(applied).toBeNull();
    expect(requestConfirm).toHaveBeenCalledWith({
      title: messages.pages.profile.replaceDraft.title,
      description: messages.pages.profile.replaceDraft.description,
      proceedText: messages.pages.profile.replaceDraft.proceed,
      cancelText: messages.pages.profile.replaceDraft.cancel,
      keepFirst: true,
    });
    expect(
      JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toEqual(browserDraft);
    expect(
      JSON.parse(localStorage.getItem(CORE_VALUE_DETAILS_STORAGE_KEY) ?? "{}"),
    ).toEqual({ old: { meaning: "old", signals: "" } });
    expect(localStorage.getItem(CREATE_FLOW_TRANSFER_PENDING_KEY)).toBe("1");
  });

  it("writes the saved draft after the person confirms replace", async () => {
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify(browserDraft),
    );
    const requestConfirm = vi.fn(async () => true);

    const applied = await continueSavedDraftFromProfile(
      async () => savedDraft,
      requestConfirm,
    );

    expect(applied).toEqual(savedDraft);
    expect(
      JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toEqual(savedDraft);
    expect(
      JSON.parse(localStorage.getItem(CORE_VALUE_DETAILS_STORAGE_KEY) ?? "{}"),
    ).toEqual(savedDraft.coreValueDetailsByChipId);
  });

  it("writes the draft as it is once the question is answered", async () => {
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify(browserDraft),
    );
    const newer = { ...savedDraft, title: "Saved on the phone meanwhile" };
    const readSaved = vi
      .fn<() => Promise<CreateFlowState | null>>()
      .mockResolvedValueOnce(savedDraft)
      .mockResolvedValueOnce(newer);

    expect(
      await continueSavedDraftFromProfile(readSaved, async () => true),
    ).toEqual(newer);
    expect(
      JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toEqual(newer);
  });

  it("keeps the browser draft when the saved one is gone by then", async () => {
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify(browserDraft),
    );
    const readSaved = vi
      .fn<() => Promise<CreateFlowState | null>>()
      .mockResolvedValueOnce(savedDraft)
      .mockResolvedValueOnce(null);

    expect(
      await continueSavedDraftFromProfile(readSaved, async () => true),
    ).toBeNull();
    expect(
      JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toEqual(browserDraft);
  });

  it("asks again about a draft another tab wrote under the question", async () => {
    const store = (draft: CreateFlowState) =>
      localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));
    const newer = { title: "Written in another tab" };
    store(browserDraft);
    const requestConfirm = vi
      .fn<() => Promise<boolean>>()
      .mockImplementationOnce(async () => {
        store(newer);
        return true;
      })
      .mockResolvedValueOnce(false);

    expect(
      await continueSavedDraftFromProfile(
        async () => savedDraft,
        requestConfirm,
      ),
    ).toBeNull();
    expect(requestConfirm).toHaveBeenCalledTimes(2);
    expect(
      JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toEqual(newer);
  });
});

describe("openRuleForInvitesFromProfile", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it("compares with the draft of the account the page shows", async () => {
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify(browserDraft),
    );
    const fetchMock = vi.fn(async (_path: string, _init?: RequestInit) =>
      Response.json(
        { error: { code: "other_account", message: "x" } },
        { status: 409 },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const requestConfirm = vi.fn(async () => false);

    expect(
      await openRuleForInvitesFromProfile(
        { id: "r1", title: "Oak Court", summary: null, document: {} },
        requestConfirm,
        "u1",
      ),
    ).toBe(false);

    const [path, init] = fetchMock.mock.calls[0];
    expect(path).toContain("/api/drafts/me");
    expect(new Headers(init?.headers).get(SHOWN_ACCOUNT_HEADER)).toBe("u1");
    expect(requestConfirm).toHaveBeenCalledTimes(1);
  });
});
