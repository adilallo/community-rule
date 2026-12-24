import React from "react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders as render, screen } from "../utils/test-utils";
import { describe, it, expect } from "vitest";
import AskOrganizer from "../../app/components/sections/AskOrganizer";
import {
  componentTestSuite,
  ComponentTestSuiteConfig,
} from "../utils/componentTestSuite";

type AskOrganizerProps = React.ComponentProps<typeof AskOrganizer>;

const baseProps: AskOrganizerProps = {
  title: "Need help?",
};

const config: ComponentTestSuiteConfig<AskOrganizerProps> = {
  component: AskOrganizer,
  name: "AskOrganizer",
  props: baseProps,
  optionalProps: {
    subtitle: "Subtitle",
    description: "Description",
    buttonText: "Button",
    className: "custom",
    palette: "default",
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

componentTestSuite<AskOrganizerProps>(config);

describe("AskOrganizer (behavioral tests)", () => {
  it("renders title", () => {
    render(<AskOrganizer title="Test Title" />);
    const title = screen.getByRole("heading", { name: "Test Title" });
    expect(title).toBeInTheDocument();
    expect(title.tagName).toBe("H2");
  });

  it("renders subtitle when provided", () => {
    render(<AskOrganizer title="Test" subtitle="Subtitle" />);
    const subtitle = screen.getByText("Subtitle");
    expect(subtitle).toBeInTheDocument();
    expect(subtitle.tagName).toBe("P");
    expect(
      screen.queryByRole("heading", { name: "Subtitle" }),
    ).not.toBeInTheDocument();
  });

  it("renders CTA button with default label", () => {
    render(<AskOrganizer title="Test" />);
    expect(
      screen.getByRole("button", {
        name: /ask an organizer/i,
      }),
    ).toBeInTheDocument();
  });

  it("opens inquiry modal when CTA is clicked", async () => {
    const user = userEvent.setup();
    render(<AskOrganizer title="Test" />);
    await user.click(screen.getByTestId("ask-organizer-cta"));
    expect(
      await screen.findByRole("dialog", { name: /ask an organizer/i }),
    ).toBeInTheDocument();
  });

  it("shows no back to home link with the inquiry modal", async () => {
    const user = userEvent.setup();
    render(<AskOrganizer title="Test" />);
    await user.click(screen.getByTestId("ask-organizer-cta"));
    await screen.findByRole("dialog", { name: /ask an organizer/i });
    expect(
      screen.queryByRole("link", { name: /back to home/i }),
    ).not.toBeInTheDocument();
  });

  it("renders button with custom text", () => {
    render(<AskOrganizer title="Test" buttonText="Contact" />);
    expect(
      screen.getByRole("button", {
        name: /contact/i,
      }),
    ).toBeInTheDocument();
  });

  it("reads dark on light with the inverse palette", () => {
    render(
      <AskOrganizer
        title="Still have questions?"
        subtitle="Get answers from an experienced organizer"
        palette="inverse"
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Still have questions?" }),
    ).toHaveClass("text-[color:var(--color-content-invert-primary)]");
    expect(screen.getByTestId("ask-organizer-cta")).toHaveClass(
      "bg-[var(--color-surface-default-secondary)]",
    );
  });

  it("sits on the page margins", () => {
    const { container } = render(<AskOrganizer title="Test Title" />);
    expect(
      container.querySelector('[data-figma-node="17487-12261"]'),
    ).toHaveClass("page-container", "py-[var(--space-1000)]");
  });
});
