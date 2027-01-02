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
  offerRulesOfThisBrowser: vi.fn(),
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
const account = { id: "user-1", email: "dani@example.com" };
const title = copy.guestClaimsTitleOne.replace("{email}", account.email);

describe("Profile pending guest claims", () => {
  test("offers attach and decline for Rules that travelled with the login link", async () => {
    fetchAuthSession.mockResolvedValue({
      user: account,
      pendingGuestRules: [{ id: "r1", title: "Garden norms" }],
    });
    fetchMyPublishedRules.mockResolvedValue([]);
    fetchServerDraftForProfile.mockResolvedValue({ hasDraft: false });
    respondToPendingGuestClaims.mockResolvedValue({ ok: true, claimed: 1 });

    render(<ProfilePageClient />);

    expect(
      await screen.findByRole("dialog", { name: title }),
    ).toBeInTheDocument();
    expect(screen.getByText("Garden norms")).toBeInTheDocument();

    await userEvent.click(
      screen.getByRole("button", { name: copy.guestClaimsAttach }),
    );

    await waitFor(() => {
      expect(respondToPendingGuestClaims).toHaveBeenCalledWith(
        "attach",
        ["r1"],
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
      <PendingGuestClaimsPrompt
        rules={rules}
        account={account}
        onResolved={onResolved}
      />,
    );

    expect(
      await screen.findByRole("dialog", { name: title }),
    ).toBeInTheDocument();

    close();

    expect(
      screen.queryByRole("dialog", { name: title }),
    ).not.toBeInTheDocument();
    expect(respondToPendingGuestClaims).not.toHaveBeenCalled();
    expect(onResolved).not.toHaveBeenCalled();

    cleanup();
    render(
      <PendingGuestClaimsPrompt
        rules={rules}
        account={account}
        onResolved={onResolved}
      />,
    );
    expect(
      await screen.findByRole("dialog", { name: title }),
    ).toBeInTheDocument();
  });

  test("declines without attaching", async () => {
    fetchAuthSession.mockResolvedValue({
      user: account,
      pendingGuestRules: [{ id: "r1", title: "Garden norms" }],
    });
    fetchMyPublishedRules.mockResolvedValue([]);
    fetchServerDraftForProfile.mockResolvedValue({ hasDraft: false });
    respondToPendingGuestClaims.mockResolvedValue({ ok: true, claimed: 0 });

    render(<ProfilePageClient />);

    await screen.findByRole("dialog", { name: title });
    await userEvent.click(
      screen.getByRole("button", { name: copy.guestClaimsDecline }),
    );

    await waitFor(() => {
      expect(respondToPendingGuestClaims).toHaveBeenCalledWith(
        "decline",
        ["r1"],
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
          account={account}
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
      user: account,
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
      screen.queryByRole("dialog", { name: title }),
    ).not.toBeInTheDocument();
  });

  test.each([
    {
      rules: ["Garden norms"],
      heading: "Add this Rule to a$&b@example.org?",
      description: copy.guestClaimsDescriptionOne,
    },
    {
      rules: ["Garden norms", "Tool Shed"],
      heading: "Add these Rules to a$&b@example.org?",
      description: copy.guestClaimsDescription,
    },
  ])("names the account: $heading", ({ rules, heading, description }) => {
    render(
      <PendingGuestClaimsPrompt
        rules={rules.map((name) => ({ id: name, title: name }))}
        account={{ id: "user-1", email: "a$&b@example.org" }}
        onResolved={vi.fn()}
      />,
    );
    expect(screen.getByRole("dialog", { name: heading })).toHaveTextContent(
      description,
    );
    rules.forEach((name) => expect(screen.getByText(name)).toBeInTheDocument());
  });
});
