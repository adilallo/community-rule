import { describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import TopWithPathname from "../../app/components/navigation/Top/TopWithPathname";
import { fireEvent, renderWithProviders, screen } from "../utils/test-utils";

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/learn",
}));

vi.mock("../../lib/create/loginRequests", () => ({
  fetchAuthSession: () => new Promise(() => {}),
}));

describe("TopWithPathname", () => {
  it("renders Profile from the server session before /api/auth/session resolves", () => {
    renderWithProviders(<TopWithPathname initialSignedIn />);
    expect(
      screen.getAllByRole("link", { name: /go to your profile/i }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.queryByRole("link", { name: /log in to your account/i }),
    ).not.toBeInTheDocument();
  });

  it("marks the page you are on", () => {
    renderWithProviders(<TopWithPathname initialSignedIn />);
    expect(
      screen.getByRole("link", { name: /navigate to learn page/i }),
    ).toHaveAttribute("aria-current", "page");
  });

  it("moves the mark to a pressed link before its page arrives", () => {
    renderWithProviders(<TopWithPathname initialSignedIn />);
    const link = (name: RegExp) => screen.getByRole("link", { name });
    const about = link(/navigate to about page/i);
    // Keeps jsdom from following the link.
    about.addEventListener("click", (event) => event.preventDefault());

    fireEvent.click(about, { metaKey: true });
    expect(about).not.toHaveAttribute("aria-current");

    fireEvent.click(about);
    expect(about).toHaveAttribute("aria-current", "page");
    expect(link(/navigate to learn page/i)).not.toHaveAttribute("aria-current");
  });
});
