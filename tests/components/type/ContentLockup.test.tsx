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
      "bg-[var(--color-surface-default-secondary)]",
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

  it("renders the feature lockup CTA as an inline text link", () => {
    renderWithProviders(
      <ContentLockup
        variant="feature"
        title="Tools for the parts that get hard"
        subtitle="Every group runs into the same knots."
        linkText="Explore the toolkit"
        linkHref="/learn"
      />,
    );

    const link = screen.getByRole("link", { name: "Explore the toolkit" });
    expect(link).toHaveAttribute("href", "/learn");
    expect(link.className).toMatch(/underline/);
    expect(link.className).toMatch(/w-fit/);
    expect(link.className).not.toMatch(/px-1/);
    expect(link.className).not.toMatch(/focus:ring-2/);
    expect(link.className).toMatch(/focus-visible:outline/);
  });

  it("renders the ask subtitle as a paragraph, not a heading", () => {
    renderWithProviders(
      <ContentLockup
        variant="ask"
        headingLevel="h2"
        title="Still have questions?"
        subtitle="Get answers from an experienced organizer"
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Still have questions?" }).tagName,
    ).toBe("H2");
    expect(
      screen.queryByRole("heading", {
        name: "Get answers from an experienced organizer",
      }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Get answers from an experienced organizer").tagName,
    ).toBe("P");
  });

  it("stacks hero titleContent and wraps about titleContent", () => {
    const { rerender } = renderWithProviders(
      <ContentLockup
        variant="hero"
        titleContent={
          <>
            <span>Build structure</span>
            <span>before you need it</span>
          </>
        }
      />,
    );

    const heroHeading = screen.getByRole("heading", {
      name: /Build structure/,
    });
    expect(heroHeading.className).toContain("flex-col");
    expect(heroHeading.className).not.toContain("flex-wrap");

    rerender(
      <ContentLockup
        variant="about"
        titleContent={
          <>
            <span>CommunityRule</span>
            <span>helps</span>
          </>
        }
      />,
    );

    const aboutHeading = screen.getByRole("heading", {
      name: /CommunityRule/,
    });
    expect(aboutHeading.className).toContain("flex-wrap");
    expect(aboutHeading.className).toContain("gap-[var(--space-250)]");
    expect(aboutHeading.className).not.toContain("flex-col");
  });

  it("renders the title as h2 when headingLevel is h2", () => {
    renderWithProviders(
      <ContentLockup
        variant="feature"
        headingLevel="h2"
        title="Tools for the parts that get hard"
      />,
    );

    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "Tools for the parts that get hard",
      }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", {
        level: 1,
        name: "Tools for the parts that get hard",
      }),
    ).not.toBeInTheDocument();
  });
});
