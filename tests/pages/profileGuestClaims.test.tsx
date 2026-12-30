import { afterEach, describe, expect, test, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import {
  cleanup,
  fireEvent,
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";
import { PendingGuestClaimsPrompt } from "../../app/(app)/_components/PendingGuestClaimsPrompt";
import ProfilePageClient from "../../app/(app)/profile/ProfilePageClient";
import messages from "../../messages/en/index";

const fetchAuthSession = vi.hoisted(() => vi.fn());
const fetchMyPublishedRules = vi.hoisted(() => vi.fn());
const fetchServerDraftForProfile = vi.hoisted(() => vi.fn());
const respondToPendingGuestClaims = vi.hoisted(() => vi.fn());

vi.mock("../../lib/create/api", () => ({
  deleteAccount: vi.fn(),
  deletePublishedRule: vi.fn(),
  deleteShownDraft: vi.fn(),
  duplicatePublishedRule: vi.fn(),
  fetchAuthSession,
  fetchMyPublishedRules,
  fetchPublishedRuleDetail: vi.fn(),
  fetchServerDraftForProfile,
  logout: vi.fn(),
  requestEmailChange: vi.fn(),
  respondToPendingGuestClaims,
}));

afterEach(() => {
  cleanup();
  fetchAuthSession.mockReset();
  fetchMyPublishedRules.mockReset();
  fetchServerDraftForProfile.mockReset();
  respondToPendingGuestClaims.mockReset();
});

const copy = messages.pages.profile;

describe("Profile pending guest claims", () => {
  test("offers attach and decline for Rules that travelled with the login link", async () => {
    fetchAuthSession.mockResolvedValue({
      user: { id: "user-1", email: "dani@example.com" },
      pendingGuestRules: [{ id: "r1", title: "Garden norms" }],
    });
    fetchMyPublishedRules.mockResolvedValue([]);
    fetchServerDraftForProfile.mockResolvedValue({ hasDraft: false });
    respondToPendingGuestClaims.mockResolvedValue({ ok: true, claimed: 1 });

    render(<ProfilePageClient />);

    expect(
      await screen.findByRole("dialog", { name: copy.guestClaimsTitle }),
    ).toBeInTheDocument();
    expect(screen.getByText("Garden norms")).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: copy.guestClaimsAttach }),
    );

    await waitFor(() => {
      expect(respondToPendingGuestClaims).toHaveBeenCalledWith(
        "attach",
        "user-1",
      );
    });
  });

  test.each([
    {
      name: "Escape",
      close: () => fireEvent.keyDown(document, { key: "Escape" }),
    },
    {
      name: "Close",
      close: () => fireEvent.click(screen.getByLabelText("Close")),
    },
    {
      name: "overlay",
      close: () => {
        const overlay = document.querySelector('[role="presentation"]');
        expect(overlay).toBeTruthy();
        fireEvent.pointerDown(overlay!);
        fireEvent.pointerUp(overlay!);
        fireEvent.click(overlay!);
      },
    },
  ] as const)("$name dismisses without declining", async ({ close }) => {
    const onResolved = vi.fn();
    const rules = [{ id: "r1", title: "Garden norms" }];
    render(
      <PendingGuestClaimsPrompt rules={rules} onResolved={onResolved} />,
    );

    expect(
      await screen.findByRole("dialog", { name: copy.guestClaimsTitle }),
    ).toBeInTheDocument();

    close();

    expect(
      screen.queryByRole("dialog", { name: copy.guestClaimsTitle }),
    ).not.toBeInTheDocument();
    expect(respondToPendingGuestClaims).not.toHaveBeenCalled();
    expect(onResolved).not.toHaveBeenCalled();

    cleanup();
    render(
      <PendingGuestClaimsPrompt rules={rules} onResolved={onResolved} />,
    );
    expect(
      await screen.findByRole("dialog", { name: copy.guestClaimsTitle }),
    ).toBeInTheDocument();
  });

  test("declines without attaching", async () => {
    fetchAuthSession.mockResolvedValue({
      user: { id: "user-1", email: "dani@example.com" },
      pendingGuestRules: [{ id: "r1", title: "Garden norms" }],
    });
    fetchMyPublishedRules.mockResolvedValue([]);
    fetchServerDraftForProfile.mockResolvedValue({ hasDraft: false });
    respondToPendingGuestClaims.mockResolvedValue({ ok: true, claimed: 0 });

    render(<ProfilePageClient />);

    await screen.findByRole("dialog", { name: copy.guestClaimsTitle });
    await userEvent.click(
      screen.getByRole("button", { name: copy.guestClaimsDecline }),
    );

    await waitFor(() => {
      expect(respondToPendingGuestClaims).toHaveBeenCalledWith(
        "decline",
        "user-1",
      );
    });
  });

  test.each([
    { pressed: copy.guestClaimsAttach, other: copy.guestClaimsDecline },
    { pressed: copy.guestClaimsDecline, other: copy.guestClaimsAttach },
  ])(
    "says Saving on $pressed and turns the other off",
    async ({ pressed, other }) => {
      respondToPendingGuestClaims.mockReturnValue(new Promise(() => {}));
      render(
        <PendingGuestClaimsPrompt
          rules={[{ id: "r1", title: "Garden norms" }]}
          onResolved={vi.fn()}
        />,
      );
      const button = screen.getByRole("button", { name: pressed });

      await userEvent.click(button);
      expect(screen.getByRole("button", { name: other })).toBeDisabled();
      await waitFor(() =>
        expect(button).toHaveAccessibleName(copy.guestClaimsSaving),
      );
      expect(button).toBeEnabled();
      expect(button).toHaveFocus();
    },
  );

  test("does not show the prompt when the login link carried no guest Rules", async () => {
    fetchAuthSession.mockResolvedValue({
      user: { id: "user-1", email: "dani@example.com" },
      pendingGuestRules: [],
    });
    fetchMyPublishedRules.mockResolvedValue([]);
    fetchServerDraftForProfile.mockResolvedValue({ hasDraft: false });

    render(<ProfilePageClient />);

    expect(
      await screen.findByRole("heading", {
        name: copy.welcomeTitleNoRules,
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("dialog", { name: copy.guestClaimsTitle }),
    ).not.toBeInTheDocument();
  });
});
