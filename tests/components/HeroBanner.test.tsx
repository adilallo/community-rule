import React from "react";
import { renderWithProviders as render, screen } from "../utils/test-utils";
import { describe, it, expect, vi } from "vitest";
import userEvent from "@testing-library/user-event";

vi.mock("../../lib/create/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/create/api")>();
  return {
    ...actual,
    fetchListedPublishedRules: vi.fn(async () => null),
    fetchPublishedRuleDetail: vi.fn(async () => null),
  };
});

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

  it("renders the team Rule card instead of a hero photograph", () => {
    render(<HeroBanner title="Test" />);
    expect(
      screen.getByText("CommunityRule Creative Team"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("img", { name: "Hero illustration" }),
    ).not.toBeInTheDocument();
  });

  it("sends Talk to a facilitator to the workshops page", () => {
    render(<HeroBanner title="Test" />);
    const cta = screen.getAllByRole("link", { name: "Talk to a facilitator" })[0];
    expect(cta).toHaveAttribute("href", "/workshops");
    expect(cta?.className).toContain(
      "bg-[var(--color-surface-default-secondary)]",
    );
  });

  it("renders both Talk to a facilitator and Create rule", () => {
    render(<HeroBanner title="Test" />);
    expect(
      screen.getByRole("link", { name: "Talk to a facilitator" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("link", { name: "Create rule" }).length,
    ).toBeGreaterThan(0);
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
    await user.click(
      screen.getByRole("button", { name: /forkability/i }),
    );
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

  it("opens Consensus copy from the Consensus chip, not Forkability", async () => {
    const user = userEvent.setup();
    render(<HeroBanner title="Test" />);
    await user.click(
      screen.getByRole("button", { name: "Open Consensus decision-making" }),
    );
    expect(
      screen.getByRole("heading", { name: "Consensus decision-making" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(
        "Anyone can copy our work and take it somewhere new. Our content is openly licensed and the code runs without our servers.",
      ),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(
        "The team makes final decisions by consensus. A proposal passes when every member agrees or stands aside.",
      ),
    ).toBeInTheDocument();
  });
});
