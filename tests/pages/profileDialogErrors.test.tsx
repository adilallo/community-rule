import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, test, vi } from "vitest";
import {
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";
import ProfilePageClient from "../../app/(app)/profile/ProfilePageClient";
import messages from "../../messages/en/index";
import { draftStorage } from "../../lib/create/draftAccount";

const api = vi.hoisted(() => ({
  deleteAccount: vi.fn(),
  deletePublishedRule: vi.fn(),
  deleteShownDraft: vi.fn(),
  duplicatePublishedRule: vi.fn(),
  fetchAuthSession: vi.fn(),
  fetchMyPublishedRules: vi.fn(),
  fetchPublishedRuleDetail: vi.fn(),
  fetchServerDraftForProfile: vi.fn(),
  logout: vi.fn(),
  requestEmailChange: vi.fn(),
  respondToPendingGuestClaims: vi.fn(),
}));

vi.mock("../../lib/create/api", () => api);

const copy = messages.pages.profile;
const deleteNamed = (title: string) =>
  copy.deleteNamed.replace("{{title}}", title);

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  localStorage.clear();
});

function signedInProfile() {
  api.fetchAuthSession.mockResolvedValue({
    user: { id: "user-1", email: "dani@example.org" },
  });
  api.fetchMyPublishedRules.mockResolvedValue([
    {
      id: "rule-1",
      title: "Fern Street Garden",
      summary: null,
      createdAt: "2026-05-01T00:00:00.000Z",
      updatedAt: "2026-05-01T00:00:00.000Z",
      role: "owner",
    },
  ]);
  api.fetchServerDraftForProfile.mockResolvedValue({
    hasDraft: true,
    state: { title: "Fern Street Garden, next year" },
    updatedAt: "2026-05-01T00:00:00.000Z",
  });
}

describe("Profile dialogs when the server refuses", () => {
  test("a Rule that was not deleted says so in its dialog, and a second try clears it", async () => {
    const user = userEvent.setup();
    signedInProfile();
    api.deletePublishedRule.mockResolvedValueOnce({
      ok: false,
      error: "nope",
      status: 500,
    });
    render(<ProfilePageClient />);

    await user.click(
      await screen.findByRole("button", {
        name: deleteNamed("Fern Street Garden"),
      }),
    );
    const dialog = screen.getByRole("dialog", {
      name: copy.deleteRuleModalTitle.replace(
        "{{title}}",
        "Fern Street Garden",
      ),
    });
    const confirm = within(dialog).getByRole("button", {
      name: copy.deleteRuleConfirmCta,
    });
    await user.click(confirm);

    expect(
      await within(dialog).findByText(copy.deleteRuleFailed),
    ).toBeInTheDocument();
    expect(confirm).toHaveAccessibleDescription(copy.deleteRuleFailed);
    expect(confirm).toHaveFocus();
    expect(screen.queryByText(copy.actionError)).not.toBeInTheDocument();

    api.deletePublishedRule.mockReturnValueOnce(new Promise(() => {}));
    await user.click(confirm);
    expect(
      within(dialog).queryByText(copy.deleteRuleFailed),
    ).not.toBeInTheDocument();
  });

  test("a Rule that is already gone says to reload the page", async () => {
    const user = userEvent.setup();
    signedInProfile();
    api.deletePublishedRule.mockResolvedValueOnce({
      ok: false,
      error: "Not found",
      status: 404,
    });
    render(<ProfilePageClient />);

    await user.click(
      await screen.findByRole("button", {
        name: deleteNamed("Fern Street Garden"),
      }),
    );
    await user.click(
      screen.getByRole("button", { name: copy.deleteRuleConfirmCta }),
    );

    expect(await screen.findByText(copy.ruleGone)).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  test("a draft that was not deleted stays, here and in the browser", async () => {
    const user = userEvent.setup();
    signedInProfile();
    api.deleteShownDraft.mockResolvedValue("failed");
    localStorage.setItem("create-flow-anonymous", '{"title":"Fern Street"}');
    render(<ProfilePageClient />);

    await screen.findByText(copy.draftInProgressBadge);
    await user.click(
      screen.getByRole("button", {
        name: deleteNamed("Fern Street Garden, next year"),
      }),
    );
    const dialog = screen.getByRole("dialog", {
      name: copy.deleteDraftModalTitle,
    });
    await user.click(
      within(dialog).getByRole("button", { name: copy.deleteDraftConfirmCta }),
    );

    expect(
      await within(dialog).findByText(copy.deleteDraftFailed),
    ).toBeInTheDocument();
    expect(draftStorage.getItem("create-flow-anonymous")).not.toBeNull();
  });

  test("a draft saved again since it was shown stays, and the next try deletes that one", async () => {
    const user = userEvent.setup();
    signedInProfile();
    const saved = (serverDraftRevision: string) => ({
      hasDraft: true,
      updatedAt: serverDraftRevision,
      state: { title: "Fern Street", serverDraftRevision },
    });
    api.deleteShownDraft.mockResolvedValue("deleted");
    api.fetchServerDraftForProfile
      .mockReset()
      .mockResolvedValueOnce(saved("2026-12-01T00:00:00.000Z"))
      .mockResolvedValueOnce(saved("2026-12-02T00:00:00.000Z"))
      .mockResolvedValue({ hasDraft: false });
    localStorage.setItem("create-flow-anonymous", '{"title":"Oak Court"}');
    render(<ProfilePageClient />);

    await user.click(
      await screen.findByRole("button", { name: deleteNamed("Fern Street") }),
    );
    const dialog = screen.getByRole("dialog", {
      name: copy.deleteDraftModalTitle,
    });
    const confirm = within(dialog).getByRole("button", {
      name: copy.deleteDraftConfirmCta,
    });
    await user.click(confirm);
    expect(
      await within(dialog).findByText(copy.deleteDraftFailed),
    ).toBeInTheDocument();

    await user.click(confirm);
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    expect(api.deleteShownDraft.mock.calls).toEqual([
      ["2026-12-01T00:00:00.000Z", "user-1"],
      ["2026-12-02T00:00:00.000Z", "user-1"],
    ]);
    // Another community, written in this browser only.
    expect(draftStorage.getItem("create-flow-anonymous")).toContain(
      "Oak Court",
    );
  });

  test.each([
    {
      name: "refused",
      answer: () =>
        Promise.resolve({
          ok: false,
          error: "The server's own words.",
          status: 400,
          isInUse: true,
        }),
      words: copy.emailChangeInUse,
    },
    {
      name: "offline",
      answer: () => Promise.reject(new Error("offline")),
      words: messages.pages.login.errors.network,
    },
  ])("an email change that is $name says so under the field", async (kase) => {
    const user = userEvent.setup();
    signedInProfile();
    api.requestEmailChange.mockImplementation(kase.answer);
    render(<ProfilePageClient />);

    await user.click(
      await screen.findByRole("button", { name: copy.optionChangeEmail }),
    );
    const dialog = screen.getByRole("dialog", {
      name: copy.emailChangeModalTitle,
    });
    const field = within(dialog).getByLabelText(copy.emailChangeNewEmailLabel);
    await user.type(field, "dani.new@example.org");
    await user.click(
      within(dialog).getByRole("button", { name: copy.emailChangeSubmit }),
    );

    await within(dialog).findByText(kase.words);
    expect(field).toHaveAccessibleDescription(kase.words);
    expect(field).toBeInvalid();

    await user.type(field, "x");
    expect(within(dialog).queryByText(kase.words)).not.toBeInTheDocument();
  });
});
