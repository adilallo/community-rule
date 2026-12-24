import { afterEach, describe, expect, test, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import {
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";
import ProfilePageClient from "../../app/(app)/profile/ProfilePageClient";
import { readLastProfileVisit } from "../../app/(app)/profile/utils/profileGreeting";
import { takeAccountDeletedMessage } from "../../lib/accountDeletedMessage";
import { testRouter } from "../mocks/navigation";
import messages from "../../messages/en/index";

const fetchAuthSession = vi.hoisted(() => vi.fn());
const fetchMyPublishedRules = vi.hoisted(() => vi.fn());
const fetchServerDraftForProfile = vi.hoisted(() => vi.fn());
const deleteAccount = vi.hoisted(() => vi.fn());

vi.mock("../../lib/create/api", () => ({
  deleteAccount,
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

afterEach(() => {
  cleanup();
  fetchAuthSession.mockReset();
  fetchMyPublishedRules.mockReset();
  fetchServerDraftForProfile.mockReset();
  deleteAccount.mockReset();
  testRouter.push.mockReset();
  testRouter.refresh.mockReset();
});

function signedInProfile() {
  fetchAuthSession.mockResolvedValue({
    user: { id: "user-1", email: "dani@example.com" },
  });
  fetchMyPublishedRules.mockResolvedValue([]);
  fetchServerDraftForProfile.mockResolvedValue({ hasDraft: false });
}

async function confirmDeleteAccount() {
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole("button", {
      name: messages.pages.profile.deleteAccount,
    }),
  );
  const dialog = await screen.findByRole("dialog", {
    name: messages.modals.deleteAccount.title,
  });
  await user.click(
    within(dialog).getByRole("checkbox", {
      name: messages.modals.deleteAccount.confirmLabel,
    }),
  );
  await user.click(
    within(dialog).getByRole("button", {
      name: messages.modals.deleteAccount.confirm,
    }),
  );
  return { user, dialog };
}

describe("Profile delete account", () => {
  test("still signs out when delete succeeds after the dialog is closed", async () => {
    signedInProfile();
    let resolveDelete: (value: { ok: true }) => void = () => {};
    deleteAccount.mockImplementationOnce(
      () =>
        new Promise<{ ok: true }>((resolve) => {
          resolveDelete = resolve;
        }),
    );
    render(<ProfilePageClient />);

    const { user, dialog } = await confirmDeleteAccount();
    await user.click(
      screen.getByRole("button", { name: messages.modals.deleteAccount.cancel }),
    );
    expect(dialog).not.toBeInTheDocument();

    resolveDelete({ ok: true });
    await waitFor(() => {
      expect(testRouter.push).toHaveBeenCalledWith("/");
    });
    expect(testRouter.refresh).toHaveBeenCalled();
    expect(
      await screen.findByText(messages.pages.profile.signInPrompt),
    ).toBeInTheDocument();
  });

  test("leaves the message for Home and forgets the last visit", async () => {
    signedInProfile();
    deleteAccount.mockResolvedValueOnce({ ok: true });
    render(<ProfilePageClient />);

    await confirmDeleteAccount();
    await waitFor(() => {
      expect(testRouter.push).toHaveBeenCalledWith("/");
    });
    expect(readLastProfileVisit("user-1")).toBeNull();
    expect(takeAccountDeletedMessage()).toBe(true);
  });

  test("does not show a failed-delete message after the dialog was dismissed", async () => {
    signedInProfile();
    let resolveDelete: (value: { ok: false; error: string }) => void = () => {};
    deleteAccount.mockImplementationOnce(
      () =>
        new Promise<{ ok: false; error: string }>((resolve) => {
          resolveDelete = resolve;
        }),
    );
    render(<ProfilePageClient />);

    const { user } = await confirmDeleteAccount();
    await user.click(
      screen.getByRole("button", { name: messages.modals.deleteAccount.cancel }),
    );
    resolveDelete({ ok: false, error: "nope" });

    await waitFor(() => {
      expect(deleteAccount).toHaveBeenCalledTimes(1);
    });
    expect(testRouter.push).not.toHaveBeenCalled();
    expect(takeAccountDeletedMessage()).toBe(false);
    expect(
      screen.queryByText(messages.pages.profile.deleteAccountFailed),
    ).not.toBeInTheDocument();
  });
});
