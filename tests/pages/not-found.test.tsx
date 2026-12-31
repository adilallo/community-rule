import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";
import NotFound from "../../app/not-found";
import MarketingLayout from "../../app/(marketing)/layout";
import MarketingNotFound from "../../app/(marketing)/not-found";
import AppNotFound from "../../app/(app)/not-found";
import CaseStudyNotFound from "../../app/(marketing-case-study)/not-found";
import messages from "../../messages/en/index";
import header from "../../messages/en/components/header.json";
import { render, renderWithProviders, screen } from "../utils/test-utils";

// A server component, which jsdom cannot render.
vi.mock("../../app/components/navigation/ConditionalNavigation", () => ({
  default: ({ isAlwaysShown }: { isAlwaysShown?: boolean }) => (
    <header data-always-shown={isAlwaysShown} />
  ),
}));

vi.mock("../../app/components/navigation/FooterWithOrigin", () => ({
  default: () => null,
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/rules/nope",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

describe("404 page", () => {
  it("keeps the site header and the skip link", () => {
    renderWithProviders(<NotFound />);
    expect(screen.getByRole("banner")).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: header.skipToContent,
      }),
    ).toHaveAttribute("href", "#main-content");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
  });

  it("shows one header and one main part inside a layout that has them", () => {
    render(
      <MarketingLayout>
        <MarketingNotFound />
      </MarketingLayout>,
    );
    expect(screen.getAllByRole("banner")).toHaveLength(1);
    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: messages.pages.notFoundPage.heading,
      }),
    ).toBeInTheDocument();
  });

  it.each([
    ["/create, /login and /invite", AppNotFound],
    ["a use case's Rule", CaseStudyNotFound],
  ])("brings its own header and main part under %s", (_where, Page) => {
    renderWithProviders(<Page />);
    expect(screen.getByRole("banner")).toHaveAttribute(
      "data-always-shown",
      "true",
    );
    expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
  });

  it("puts the template line above the chips", () => {
    renderWithProviders(<NotFound />);
    const hint = screen.getByText(messages.pages.notFoundPage.templateHint);
    const chip = screen.getByText("Consensus");
    expect(
      hint.compareDocumentPosition(chip) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
