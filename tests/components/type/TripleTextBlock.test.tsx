import "@testing-library/jest-dom/vitest";
import { describe, expect, it } from "vitest";
import TripleTextBlock from "../../../app/components/type/TripleTextBlock";
import {
  renderWithProviders as render,
  screen,
} from "../../utils/test-utils";

describe("TripleTextBlock", () => {
  it("renders each column once, on the page margins", () => {
    const { container } = render(
      <TripleTextBlock
        columns={[{ title: "Only headline", description: "Only body." }]}
      />,
    );

    expect(
      screen.getByRole("heading", { level: 3, name: "Only headline" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Only body.")).toBeInTheDocument();
    expect(container.querySelector("section")?.firstElementChild).toHaveClass(
      "page-container",
      "section-space",
    );
  });

  it("renders the section heading, both paragraphs and the button", () => {
    render(
      <TripleTextBlock
        title="Why horizontal groups need CommunityRule"
        ctaText="Set up your community"
        ctaHref="/create"
        columns={[
          {
            title: "Share the work",
            description: "First paragraph.",
            descriptionSecondary: "Second paragraph.",
          },
        ]}
      />,
    );

    expect(
      screen.getByRole("region", {
        name: "Why horizontal groups need CommunityRule",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/First paragraph\.\s+Second paragraph\./),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Set up your community" }),
    ).toHaveAttribute("href", "/create");
  });
});
