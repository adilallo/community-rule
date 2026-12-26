import { StrictMode } from "react";
import { fireEvent } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import {
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";
import ProfilePageClient from "../../app/(app)/profile/ProfilePageClient";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { draftSavedMessage } from "../../lib/create/exitMessages";
import type { ServerDraftForProfile } from "../../lib/create/api";
import { testRouter } from "../mocks/navigation";
import messages from "../../messages/en/index";

const fetchAuthSession = vi.hoisted(() => vi.fn());
const fetchMyPublishedRules = vi.hoisted(() => vi.fn());
const fetchServerDraftForProfile = vi.hoisted(() => vi.fn());

vi.mock("../../lib/create/api", () => ({
  deleteAccount: vi.fn(),
  deletePublishedRule: vi.fn(),
  deleteServerDraft: vi.fn(),
  duplicatePublishedRule: vi.fn(),
  fetchAuthSession,
  fetchMyPublishedRules,
  fetchPublishedRuleDetail: vi.fn(),
  fetchServerDraftForProfile,
  logout: vi.fn(),
  requestEmailChange: vi.fn(),
  respondToPendingGuestClaims: vi.fn(),
}));

const staleDraft: ServerDraftForProfile = {
  hasDraft: true,
  updatedAt: "2026-01-01T00:00:00.000Z",
  state: {
    title: "Stale draft",
    currentStep: "community-context",
    communityContext: "Loaded when the page opened.",
  },
};

const freshDraft: ServerDraftForProfile = {
  hasDraft: true,
  updatedAt: "2026-02-01T00:00:00.000Z",
  state: {
    title: "Fresh draft",
    currentStep: "community-name",
    communityContext: "Saved in another tab.",
  },
};

afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  fetchAuthSession.mockReset();
  fetchMyPublishedRules.mockReset();
  fetchServerDraftForProfile.mockReset();
  testRouter.push.mockReset();
});

function signedInProfile() {
  fetchAuthSession.mockResolvedValue({
    user: { id: "user-1", email: "dani@example.com" },
  });
  fetchMyPublishedRules.mockResolvedValue([]);
}

describe("Profile after Save and exit", () => {
  test("says once that the draft is saved, and shows it", async () => {
    signedInProfile();
    fetchServerDraftForProfile.mockResolvedValue(freshDraft);
    draftSavedMessage.leave();
    const saved = messages.pages.profile.draftSavedTitle;
    const how = messages.pages.profile.draftSavedDescription;
    const first = render(
      <StrictMode>
        <ProfilePageClient />
      </StrictMode>,
    );
    expect(
      await screen.findByRole("button", { name: "Continue Fresh draft" }),
    ).toBeVisible();
    expect(screen.getByText(saved)).toBeVisible();
    expect(screen.getByText(how)).toBeVisible();
    first.unmount();
    render(<ProfilePageClient />);
    await screen.findByRole("button", { name: "Continue Fresh draft" });
    expect(screen.queryByText(saved)).not.toBeInTheDocument();
    expect(screen.queryByText(how)).not.toBeInTheDocument();
  });
});

describe("Profile continue draft", () => {
  test("seeds the draft fetched at click time, not the snapshot from page load", async () => {
    signedInProfile();
    fetchServerDraftForProfile
      .mockResolvedValueOnce(staleDraft)
      .mockResolvedValueOnce(freshDraft);
    render(<ProfilePageClient />);

    const continueButton = await screen.findByRole("button", {
      name: "Continue Stale draft",
    });
    fireEvent.click(continueButton);

    await waitFor(() => {
      expect(testRouter.push).toHaveBeenCalledWith("/create/community-name");
    });
    expect(
      JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toEqual(freshDraft.state);
    expect(fetchServerDraftForProfile).toHaveBeenCalledTimes(2);
  });

  test("opens changes to a finished Rule on that Rule", async () => {
    signedInProfile();
    const edit: ServerDraftForProfile = {
      hasDraft: true,
      updatedAt: "2026-02-01T00:00:00.000Z",
      state: {
        title: "Fern Street Farm",
        currentStep: "final-review",
        editingPublishedRuleId: "rule-1",
      },
    };
    fetchServerDraftForProfile.mockResolvedValue(edit);
    render(<ProfilePageClient />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Continue Fern Street Farm" }),
    );

    await waitFor(() => {
      expect(testRouter.push).toHaveBeenCalledWith("/create/edit-rule");
    });
    expect(
      JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toEqual(edit.state);
  });

  test("asks to replace when the browser matches the loaded card but the server draft changed", async () => {
    signedInProfile();
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify(staleDraft.state),
    );
    fetchServerDraftForProfile
      .mockResolvedValueOnce(staleDraft)
      .mockResolvedValueOnce(freshDraft);
    render(<ProfilePageClient />);

    const continueButton = await screen.findByRole("button", {
      name: "Continue Stale draft",
    });
    fireEvent.click(continueButton);

    expect(
      await screen.findByRole("dialog", {
        name: messages.pages.profile.replaceDraft.title,
      }),
    ).toBeInTheDocument();
    expect(testRouter.push).not.toHaveBeenCalled();
    expect(
      JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toEqual(staleDraft.state);
  });

  test("opens what was saved elsewhere while the question was open", async () => {
    signedInProfile();
    const newest: ServerDraftForProfile = {
      hasDraft: true,
      updatedAt: "2026-03-01T00:00:00.000Z",
      state: { title: "Newest draft", currentStep: "community-size" },
    };
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({ title: "Oak Court" }),
    );
    fetchServerDraftForProfile
      .mockResolvedValueOnce(staleDraft)
      .mockResolvedValueOnce(freshDraft)
      .mockResolvedValueOnce(newest);
    render(<ProfilePageClient />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Continue Stale draft" }),
    );
    fireEvent.click(
      await screen.findByRole("button", {
        name: messages.pages.profile.replaceDraft.proceed,
      }),
    );

    await waitFor(() => {
      expect(testRouter.push).toHaveBeenCalledWith("/create/community-size");
    });
    expect(
      JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toEqual(newest.state);
  });

  test("a second Continue click does not start another fetch", async () => {
    signedInProfile();
    let releaseFresh: (draft: ServerDraftForProfile) => void = () => {};
    fetchServerDraftForProfile
      .mockResolvedValueOnce(staleDraft)
      .mockImplementationOnce(
        () =>
          new Promise<ServerDraftForProfile>((resolve) => {
            releaseFresh = resolve;
          }),
      );
    render(<ProfilePageClient />);

    const continueButton = await screen.findByRole("button", {
      name: "Continue Stale draft",
    });
    fireEvent.click(continueButton);
    fireEvent.click(continueButton);

    expect(fetchServerDraftForProfile).toHaveBeenCalledTimes(2);
    releaseFresh(freshDraft);
    await waitFor(() => {
      expect(testRouter.push).toHaveBeenCalledWith("/create/community-name");
    });
    expect(fetchServerDraftForProfile).toHaveBeenCalledTimes(2);
  });
});
