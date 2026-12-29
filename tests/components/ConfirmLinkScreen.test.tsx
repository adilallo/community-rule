import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  act,
  createEvent,
  fireEvent,
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import { ConfirmLinkScreen } from "../../app/(app)/_components/ConfirmLinkScreen";

const { navMock } = vi.hoisted(() => ({
  navMock: {
    push: vi.fn(),
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: navMock.push,
    replace: vi.fn(),
    prefetch: vi.fn(),
    refresh: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/login/confirm",
}));

const baseProps = {
  title: "Open this login link",
  description: "Press continue to log in.",
  buttonLabel: "Continue",
  action: "/api/auth/magic-link/verify?token=abcdefghijkl",
  token: "abcdefghijkl",
  backHref: "/",
  backLabel: "← Back to home",
  missingTitle: "This login link is missing",
  missingDescription: "Request a new login link from the login page.",
  missingHref: "/login",
  missingButtonLabel: "Go to log in",
};

describe("ConfirmLinkScreen", () => {
  beforeEach(() => {
    navMock.push.mockReset();
  });

  it("posts the token when Continue is pressed", () => {
    const { container } = render(<ConfirmLinkScreen {...baseProps} />);

    expect(
      screen.getByRole("heading", { name: "Open this login link" }),
    ).toBeInTheDocument();
    const form = container.querySelector("form");
    expect(form).toHaveAttribute("method", "POST");
    expect(form).toHaveAttribute(
      "action",
      "/api/auth/magic-link/verify?token=abcdefghijkl",
    );
    expect(container.querySelector('input[name="token"]')).toHaveValue(
      "abcdefghijkl",
    );
    expect(screen.getByRole("button", { name: "Continue" })).toHaveAttribute(
      "type",
      "submit",
    );
  });

  it("focuses Continue when the page opens", async () => {
    render(<ConfirmLinkScreen {...baseProps} />);

    await waitFor(() => {
      expect(screen.getByRole("button", { name: "Continue" })).toHaveFocus();
    });
    expect(screen.queryByLabelText("Close")).not.toBeInTheDocument();
  });

  it("offers a way back when the token is missing", () => {
    render(<ConfirmLinkScreen {...baseProps} token="" action="" />);

    expect(
      screen.getByRole("heading", { name: "This login link is missing" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Continue" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Go to log in" })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(document.title).toBe("This login link is missing — CommunityRule");
  });

  it("treats a link that was cut short as missing", () => {
    render(<ConfirmLinkScreen {...baseProps} token="abc" />);

    expect(
      screen.getByRole("heading", { name: "This login link is missing" }),
    ).toBeInTheDocument();
  });

  it("sends the one-time link once, and works again after Back", () => {
    const { container } = render(<ConfirmLinkScreen {...baseProps} />);
    const form = container.querySelector("form") as HTMLFormElement;
    const button = screen.getByRole("button", { name: "Continue" });

    // fireEvent returns false when the submit was cancelled.
    expect(fireEvent.submit(form)).toBe(true);
    expect(button).toHaveAttribute("aria-busy", "true");
    const again = createEvent.click(button);
    fireEvent(button, again);
    expect(again.defaultPrevented).toBe(true);

    const pageShow = new Event("pageshow");
    Object.defineProperty(pageShow, "persisted", { value: true });
    act(() => {
      window.dispatchEvent(pageShow);
    });
    expect(button).not.toHaveAttribute("aria-busy");
  });

  it("says Opening on the pressed button when the page takes long", () => {
    vi.useFakeTimers();
    const { container } = render(<ConfirmLinkScreen {...baseProps} />);
    const button = screen.getByRole("button", { name: "Continue" });

    fireEvent.submit(container.querySelector("form") as HTMLFormElement);
    act(() => vi.advanceTimersByTime(299));
    expect(button).toHaveAccessibleName("Continue");
    act(() => vi.advanceTimersByTime(1));
    expect(button).toHaveAccessibleName("Opening");
    vi.useRealTimers();
  });

  it("offers two choices, each with its own answer, and sends one", async () => {
    const { container } = render(
      <ConfirmLinkScreen
        {...baseProps}
        choices={[
          { label: "Keep my draft", fields: { draft: "keep" } },
          { label: "Use the other", fields: { draft: "replace" } },
        ]}
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Continue" }),
    ).not.toBeInTheDocument();
    const buttons = screen.getAllByRole("button");
    expect(buttons[0]).toHaveAccessibleName("Keep my draft");
    expect(buttons[1]).toHaveAccessibleName("Use the other");
    expect(buttons).toHaveLength(2);
    await waitFor(() => expect(buttons[0]).toHaveFocus());

    const sent = buttons.map((button) => {
      const { form } = button as HTMLButtonElement;
      return Object.fromEntries(new FormData(form as HTMLFormElement));
    });
    expect(sent).toEqual([
      { token: "abcdefghijkl", draft: "keep" },
      { token: "abcdefghijkl", draft: "replace" },
    ]);

    fireEvent.submit(container.querySelector("form") as HTMLFormElement);
    expect(buttons[0]).toHaveAttribute("aria-busy", "true");
    expect(buttons[0]).toBeEnabled();
    expect(buttons[1]).toBeDisabled();
  });

  it("draws the way home in gray text inside the black card on phones", () => {
    render(<ConfirmLinkScreen {...baseProps} />);

    const inCard = screen
      .getAllByRole("link", { name: "← Back to home" })
      .find((link) => link.closest('[role="dialog"]'));
    expect(inCard?.parentElement).toHaveClass(
      "text-[var(--color-content-default-tertiary)]",
    );
    expect(inCard?.className).not.toMatch(/text-\[/);
  });
});
