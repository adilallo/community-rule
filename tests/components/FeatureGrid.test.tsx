import React from "react";
import { renderWithProviders as render, screen } from "../utils/test-utils";
import { describe, it, expect } from "vitest";
import FeatureGrid from "../../app/components/sections/FeatureGrid";
import {
  componentTestSuite,
  ComponentTestSuiteConfig,
} from "../utils/componentTestSuite";

type FeatureGridProps = React.ComponentProps<typeof FeatureGrid>;

const baseProps: FeatureGridProps = {
  title: "Feature Tools",
  subtitle: "Everything you need",
};

const config: ComponentTestSuiteConfig<FeatureGridProps> = {
  component: FeatureGrid,
  name: "FeatureGrid",
  props: baseProps,
  optionalProps: {
    className: "custom-class",
    title: undefined,
    subtitle: undefined,
  },
  primaryRole: "region",
  testCases: {
    renders: true,
    accessibility: true,
    keyboardNavigation: false,
    disabledState: false,
    errorState: false,
  },
};

componentTestSuite<FeatureGridProps>(config);

describe("FeatureGrid (behavioral tests)", () => {
  it("renders title and subtitle", () => {
    render(<FeatureGrid title="Test Title" subtitle="Test Subtitle" />);
    const title = screen.getByRole("heading", { name: "Test Title" });
    expect(title).toBeInTheDocument();
    expect(title.tagName).toBe("H2");
    expect(screen.getByText("Test Subtitle")).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: "Test Subtitle" }),
    ).not.toBeInTheDocument();
  });

  it("links three cards to their step of Create and one to How it works", () => {
    render(<FeatureGrid title="Test" subtitle="Test" />);
    expect(
      screen.getByRole("link", { name: /Choose how you decide/ }),
    ).toHaveAttribute("href", "/create/decision-approaches");
    expect(
      screen.getByRole("link", { name: /Name your values/ }),
    ).toHaveAttribute("href", "/how-it-works");
    expect(
      screen.getByRole("link", { name: /Define membership/ }),
    ).toHaveAttribute("href", "/create/membership-methods");
    expect(
      screen.getByRole("link", { name: /Plan for conflict/ }),
    ).toHaveAttribute("href", "/create/conflict-management");
  });

  it("sends Explore the patterns to the templates page", () => {
    render(<FeatureGrid title="Test" subtitle="Test" />);
    expect(
      screen.getByRole("link", { name: "Explore the patterns" }),
    ).toHaveAttribute("href", "/templates");
  });

  it("puts Explore the patterns on its own line under the paragraph", () => {
    render(<FeatureGrid title="Test" subtitle="Everything you need" />);
    expect(screen.getByText("Everything you need")).not.toContainElement(
      screen.getByRole("link", { name: "Explore the patterns" }),
    );
  });

  it("does not apply a focus ring to the entire grid shell", () => {
    render(<FeatureGrid title="Test" subtitle="Test" />);
    const shell = document.querySelector('[data-figma-node="18632-10668"]');
    expect(shell?.className).not.toContain("focus-within:ring-2");
    expect(shell).toHaveClass("bg-[#111111]", "md:rounded-[var(--radius-500)]");
    expect(shell?.className).not.toMatch(/(^|\s)rounded-/);
  });

  it("has proper accessibility attributes", () => {
    render(<FeatureGrid title="Test" subtitle="Test" />);
    const section = document.querySelector("section");
    expect(section).toHaveAttribute("aria-labelledby", "feature-grid-headline");
  });

  it("handles missing props gracefully", () => {
    render(<FeatureGrid />);
    const section = document.querySelector("section");
    expect(section).toBeInTheDocument();
  });

  it("uses Figma invert surface colors on feature cards", () => {
    render(<FeatureGrid title="Test" subtitle="Test" />);
    expect(
      screen.getByRole("link", { name: /Choose how you decide/ }).className,
    ).toContain("brand-lavender");
    expect(
      screen.getByRole("link", { name: /Name your values/ }).className,
    ).toContain("brand-lime");
    expect(
      screen.getByRole("link", { name: /Define membership/ }).className,
    ).toContain("brand-teal");
    expect(
      screen.getByRole("link", { name: /Plan for conflict/ }).className,
    ).toContain("brand-red");
  });

  it("marks the content block with the Figma node id", () => {
    render(<FeatureGrid title="Test" subtitle="Test" />);
    expect(
      document.querySelector('[data-figma-node="18632-10668"]'),
    ).toBeInTheDocument();
  });

  it("uses Figma responsive typography on the feature lockup", () => {
    render(<FeatureGrid title="Test Title" subtitle="Test Subtitle" />);
    const title = screen.getByRole("heading", { name: "Test Title" });
    expect(title.closest('[class*="content-lockup-m"]')).toHaveClass(
      "md:content-lockup-l",
    );
    expect(screen.getByText("Test Subtitle").tagName).toBe("P");
  });

  it("draws an icon and an arrow on each card, hidden from screen readers", () => {
    render(<FeatureGrid title="Test" subtitle="Test" />);
    const icons = document.querySelectorAll("a svg");
    expect(icons).toHaveLength(8);
    icons.forEach((icon) => {
      expect(icon).toHaveAttribute("aria-hidden", "true");
    });
    expect(
      screen.getByRole("link", {
        name: /^Plan for conflict\s*Agree on how to handle disagreement/,
      }),
    ).toBeInTheDocument();
  });
});
