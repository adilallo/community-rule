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

  it("renders the buttons it is given under the text", () => {
    renderWithProviders(
      <ContentLockup
        title="Collaborate"
        buttons={<a href="/how-it-works">Learn how CommunityRule works</a>}
      />,
    );

    expect(
      screen.getByRole("link", { name: "Learn how CommunityRule works" }),
    ).toHaveAttribute("href", "/how-it-works");
  });

  it("uses the display and paragraph steps on the hero lockup", () => {
    renderWithProviders(
      <ContentLockup
        variant="hero"
        title="Collaborate"
        subtitle="with clarity"
        description="Help your community make important decisions."
      />,
    );

    expect(screen.getByRole("heading", { name: "Collaborate" })).toHaveClass(
      "text-small-display",
      "min-[560px]:text-large-display",
      "md:text-medium-display",
      "lg2:text-large-display",
      "xl:text-x-large-display",
      "font-medium",
    );
    expect(
      screen.getByText("Help your community make important decisions."),
    ).toHaveClass("body-text");
  });

  it.each([
    ["S", "content-lockup-s"],
    ["M", "content-lockup-m"],
    ["L", "content-lockup-l"],
  ] as const)("draws size %s", (size, className) => {
    const { container } = renderWithProviders(
      <ContentLockup size={size} title="Tools" icon={<svg />} />,
    );

    expect(container.querySelector(`.${className}`)).toContainElement(
      container.querySelector("svg"),
    );
  });

  it("colors the inverse palette for light surfaces", () => {
    renderWithProviders(
      <ContentLockup
        palette="inverse"
        title="Tools"
        description="For groups"
      />,
    );

    expect(screen.getByRole("heading", { name: "Tools" })).toHaveClass(
      "text-[color:var(--color-content-invert-primary)]",
    );
    expect(screen.getByText("For groups")).toHaveClass(
      "text-[color:var(--color-content-invert-primary)]",
    );
  });

  it("renders the link under the text", () => {
    renderWithProviders(
      <ContentLockup
        size="S"
        title="Tools for the parts that get hard"
        subtitle="Every group runs into the same problems."
        linkText="Explore the toolkit"
        linkHref="/learn"
      />,
    );

    const link = screen.getByRole("link", { name: "Explore the toolkit" });
    expect(link).toHaveAttribute("href", "/learn");
    expect(link).toHaveClass(
      "underline",
      "w-fit",
      "focus-visible:shadow-[var(--shadow-focus-default)]",
    );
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

    const title = screen.getByRole("heading", {
      name: "Still have questions?",
    });
    expect(title.tagName).toBe("H2");
    expect(title).toHaveClass("section-title");
    expect(
      screen.queryByRole("heading", {
        name: "Get answers from an experienced organizer",
      }),
    ).not.toBeInTheDocument();
    const subtitle = screen.getByText(
      "Get answers from an experienced organizer",
    );
    expect(subtitle.tagName).toBe("P");
    expect(subtitle).toHaveClass("body-text", "mx-auto");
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

  it("keeps the line under the learn heading out of the headings", () => {
    renderWithProviders(
      <ContentLockup
        variant="learn"
        headingLevel="h2"
        title="Organizing is hard"
        subtitle="Find answers to your questions."
      />,
    );

    expect(screen.getAllByRole("heading")).toHaveLength(1);
    expect(screen.getByText("Find answers to your questions.").tagName).toBe(
      "P",
    );
  });

  it("renders the title as h2 when headingLevel is h2", () => {
    renderWithProviders(
      <ContentLockup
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
