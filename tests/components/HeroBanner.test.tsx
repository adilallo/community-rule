import React from "react";
import { renderWithProviders as render, screen } from "../utils/test-utils";
import { describe, it, expect } from "vitest";
import userEvent from "@testing-library/user-event";

import HeroBanner from "../../app/components/sections/HeroBanner";
import {
  componentTestSuite,
  ComponentTestSuiteConfig,
} from "../utils/componentTestSuite";

type HeroBannerProps = React.ComponentProps<typeof HeroBanner>;

const baseProps: HeroBannerProps = {
  title: "Welcome",
};

const config: ComponentTestSuiteConfig<HeroBannerProps> = {
  component: HeroBanner,
  name: "HeroBanner",
  props: baseProps,
  optionalProps: {
    subtitle: "Subtitle",
    description: "Description",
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

componentTestSuite<HeroBannerProps>(config);

describe("HeroBanner (behavioral tests)", () => {
  it("renders title", () => {
    render(<HeroBanner title="Test Title" />);
    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /Test Title\s+before you need it/,
      }),
    ).toBeInTheDocument();
  });

  it("renders subtitle in the same h1 as the title", () => {
    render(<HeroBanner title="Test" subtitle="Subtitle" />);
    expect(
      screen.getByRole("heading", { level: 1, name: /Test\s+Subtitle/ }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { level: 2, name: "Subtitle" }),
    ).not.toBeInTheDocument();
  });

  it("puts a notice before the headline, and nothing there without one", () => {
    const { rerender } = render(<HeroBanner title="Test" />);
    const lockup = () =>
      screen.getByRole("heading", { level: 1 }).closest(".lg\\:row-start-2");
    expect(lockup()?.previousElementSibling).toBeNull();
    rerender(<HeroBanner title="Test" notice={<p>Your Rule</p>} />);
    expect(lockup()?.previousElementSibling).toContainElement(
      screen.getByText("Your Rule"),
    );
  });

  it("renders the team Rule card instead of a hero photograph", () => {
    render(<HeroBanner title="Test" />);
    expect(screen.getByText("CommunityRule Creative Team")).toBeInTheDocument();
    expect(
      screen.queryByRole("img", { name: "Hero illustration" }),
    ).not.toBeInTheDocument();
  });

  it("sends Talk to a facilitator to the workshops page", () => {
    render(<HeroBanner title="Test" />);
    const cta = screen.getAllByRole("link", {
      name: "Talk to a facilitator",
    })[0];
    expect(cta).toHaveAttribute("href", "/workshops");
  });

  it("puts a filled Create rule before an outlined Talk to a facilitator", () => {
    render(<HeroBanner title="Test" />);
    const links = screen.getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "Create rule",
      "Talk to a facilitator",
    ]);
    const filled = "bg-[var(--color-surface-default-secondary)]";
    expect(links[0].className).toContain(filled);
    expect(links[1].className).not.toContain(filled);
  });

  it("opens the team Rule from the card and a part from a chip", async () => {
    const user = userEvent.setup();
    render(<HeroBanner title="Test" />);
    await user.click(
      screen.getByRole("button", {
        name: "Open CommunityRule Creative Team’s Rule",
      }),
    );
    expect(
      screen.getByRole("dialog", {
        name: "CommunityRule Creative Team",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("Back to Home")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Back to Home" }));
    await user.click(screen.getByRole("button", { name: /forkability/i }));
    expect(
      screen.getByRole("heading", { name: "Forkability" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Anyone can copy our work and take it somewhere new. Our content is openly licensed and the code runs without our servers.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("When it slips")).not.toBeInTheDocument();
  });

  it("opens Lazy consensus copy from its own chip, not Forkability", async () => {
    const user = userEvent.setup();
    render(<HeroBanner title="Test" />);
    await user.click(
      screen.getByRole("button", { name: "Open Lazy consensus" }),
    );
    expect(
      screen.getByRole("heading", { name: "Lazy consensus" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(
        "Anyone can copy our work and take it somewhere new. Our content is openly licensed and the code runs without our servers.",
      ),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(
        "This is how we make every big decision. A proposal goes to all three of us and passes after three working days if none of us objects. If one of us is away we wait up to ten. An objection stops it even if it comes late. Then we talk it through.",
      ),
    ).toBeInTheDocument();
  });
});
