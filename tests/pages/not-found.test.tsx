import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";
import NotFound from "../../app/not-found";
import messages from "../../messages/en/index";
import header from "../../messages/en/components/header.json";
import { renderWithProviders, screen } from "../utils/test-utils";

// A server component, which jsdom cannot render.
vi.mock("../../app/components/navigation/ConditionalNavigation", () => ({
  default: () => <header />,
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

  it("puts the template line above the chips", () => {
    renderWithProviders(<NotFound />);
    const hint = screen.getByText(messages.pages.notFoundPage.templateHint);
    const chip = screen.getByText("Consensus");
    expect(
      hint.compareDocumentPosition(chip) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});
