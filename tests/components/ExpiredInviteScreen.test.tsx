import { describe, expect, it, vi, beforeEach } from "vitest";
import { renderWithProviders as render, screen } from "../utils/test-utils";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { ExpiredInviteScreen } from "../../app/(app)/invite/_components/ExpiredInviteScreen";

const { navMock, resendMock } = vi.hoisted(() => ({
  navMock: {
    searchParams: new URLSearchParams("token=abcdefghijkl"),
    push: vi.fn(),
  },
  resendMock: vi.fn(),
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
  useSearchParams: () => navMock.searchParams,
  usePathname: () => "/invite/expired",
}));

vi.mock("../../lib/create/api", () => ({
  resendExpiredStakeholderInvite: (...args: unknown[]) => resendMock(...args),
}));

describe("ExpiredInviteScreen", () => {
  beforeEach(() => {
    navMock.searchParams = new URLSearchParams("token=abcdefghijkl");
    navMock.push.mockReset();
    resendMock.mockReset();
    resendMock.mockResolvedValue({ ok: true });
  });

  it("asks for the invited email and sends a new link", async () => {
    const user = userEvent.setup();
    render(<ExpiredInviteScreen />);

    expect(
      screen.getByRole("heading", { level: 1, name: "This link has expired" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /CommunityRule/ })).toHaveAttribute(
      "href",
      "/",
    );
    await user.type(
      screen.getByLabelText("Email address"),
      "inv@example.com",
    );
    await user.click(
      screen.getByRole("button", { name: "Send a new link" }),
    );

    expect(resendMock).toHaveBeenCalledWith(
      "abcdefghijkl",
      "inv@example.com",
    );
    const sentHeading = await screen.findByRole("heading", {
      name: "Check your email",
    });
    expect(sentHeading).toHaveFocus();
    expect(screen.queryByLabelText("Email address")).not.toBeInTheDocument();
  });

  it("says that the Rule was deleted instead of asking for an address", () => {
    render(<ExpiredInviteScreen ruleDeleted />);
    expect(
      screen.getByRole("heading", { level: 1, name: "This Rule was deleted" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Ask the person who invited you."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toBeVisible();
  });

  it("says so too when the Rule was deleted while the page was open", async () => {
    const user = userEvent.setup();
    resendMock.mockResolvedValue({ ok: true, ruleDeleted: true });
    render(<ExpiredInviteScreen />);
    await user.type(screen.getByRole("textbox"), "inv@example.com");
    await user.click(screen.getByRole("button", { name: "Send a new link" }));
    expect(
      await screen.findByRole("heading", { name: "This Rule was deleted" }),
    ).toHaveFocus();
    expect(screen.queryByText(/on its way/)).not.toBeInTheDocument();
  });

  it("says above the button when the link could not be sent", async () => {
    const user = userEvent.setup();
    resendMock.mockResolvedValue({ ok: false });
    render(<ExpiredInviteScreen />);
    const field = screen.getByRole("textbox", { name: /email address/i });
    await user.type(field, "maya@example.org");
    const send = screen.getByRole("button", { name: /send/i });
    await user.click(send);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Something went wrong. Try again.",
    );
    expect(send).toHaveAccessibleDescription("Something went wrong. Try again.");
    await user.type(field, "x");
    expect(screen.getByRole("alert")).toBeEmptyDOMElement();
  });
});
