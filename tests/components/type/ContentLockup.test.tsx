import "@testing-library/jest-dom/vitest";
import { describe, it, expect } from "vitest";
import ContentLockup from "../../../app/components/type/ContentLockup";
import { renderWithProviders, screen } from "../../utils/test-utils";

describe("ContentLockup", () => {
  it("renders hero title and description", () => {
    renderWithProviders(
      <ContentLockup
        variant="hero"
        title="Collaborate"
        subtitle="with clarity"
        description="Help your community make important decisions."
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Collaborate" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "with clarity" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Help your community make important decisions."),
    ).toBeInTheDocument();
  });

  it("uses the inverse filled palette on the hero CTA", () => {
    renderWithProviders(
      <ContentLockup
        variant="hero"
        title="Collaborate"
        ctaText="Learn how CommunityRule works"
        ctaHref="/how-it-works"
      />,
    );

    const cta = screen.getAllByRole("link", {
      name: "Learn how CommunityRule works",
    })[0];
    expect(cta?.className).toContain(
      "bg-[var(--color-surface-default-primary)]",
    );
  });

  it("uses Display line-height and Small/Paragraph on the hero lockup", () => {
    renderWithProviders(
      <ContentLockup
        variant="hero"
        title="Collaborate"
        subtitle="with clarity"
        description="Help your community make important decisions."
      />,
    );

    const title = screen.getByRole("heading", { name: "Collaborate" });
    expect(title.className).toContain("max-sm:leading-[110%]");
    expect(title.className).toContain("font-medium");

    const description = screen.getByText(
      "Help your community make important decisions.",
    );
    expect(description.className).toContain("text-small-paragraph");
    expect(description.className).toContain("sm:text-large-paragraph");
  });
});
