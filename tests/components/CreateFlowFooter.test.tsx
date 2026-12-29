import React from "react";
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders as render } from "../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import CreateFlowFooter from "../../app/components/navigation/CreateFlowFooter";
import Button from "../../app/components/buttons/Button";
import {
  componentTestSuite,
  ComponentTestSuiteConfig,
} from "../utils/componentTestSuite";

type CreateFlowFooterProps = React.ComponentProps<typeof CreateFlowFooter>;

const baseProps: CreateFlowFooterProps = {};

const config: ComponentTestSuiteConfig<CreateFlowFooterProps> = {
  component: CreateFlowFooter,
  name: "CreateFlowFooter",
  props: baseProps,
  requiredProps: [],
  optionalProps: {
    secondButton: <Button>Next</Button>,
    hasProgressBar: true,
    className: "test-class",
  },
  primaryRole: "contentinfo",
  testCases: {
    renders: true,
    accessibility: true,
    keyboardNavigation: false,
    disabledState: false,
    errorState: false,
  },
};

componentTestSuite<CreateFlowFooterProps>(config);

describe("CreateFlowFooter (behavioral tests)", () => {
  it("renders Back button", () => {
    render(<CreateFlowFooter onBackClick={() => {}} />);
    const backButton = screen.getByRole("button", { name: "Back" });
    expect(backButton).toBeInTheDocument();
  });

  it("has no Back button when there is nowhere to go back to", () => {
    render(<CreateFlowFooter secondButton={<Button>Next</Button>} />);
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();
    expect(screen.getByRole("button", { name: "Next" })).toBeInTheDocument();
  });

  it("keeps Back in its place, turned off, with backDisabled", () => {
    render(<CreateFlowFooter onBackClick={() => {}} backDisabled />);
    expect(screen.getByRole("button", { name: "Back" })).toBeDisabled();
  });

  it("makes only the words on Back smaller with smallBackOnPhones", () => {
    const { rerender } = render(<CreateFlowFooter onBackClick={() => {}} />);
    const back = () => screen.getByRole("button", { name: "Back" });
    expect(back()).not.toHaveClass("max-md:py-[var(--space-300)]");
    rerender(<CreateFlowFooter onBackClick={() => {}} smallBackOnPhones />);
    expect(back()).toHaveClass("max-md:py-[var(--space-300)]", "md:button-m");
  });

  it("renders progress bar when hasProgressBar is true", () => {
    render(<CreateFlowFooter hasProgressBar={true} />);
    const footer = screen.getByRole("contentinfo", {
      name: "Create Flow Footer",
    });
    expect(footer).toBeInTheDocument();
    const bar = screen.getByRole("progressbar");
    expect(bar).toHaveAttribute("aria-valuenow", "0");
  });

  it("passes proportionBarProgress to the progress bar", () => {
    render(
      <CreateFlowFooter hasProgressBar={true} proportionBarProgress="1-1" />,
    );
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      String(1 / 9),
    );
  });

  it("does not render progress bar when hasProgressBar is false", () => {
    const { container } = render(<CreateFlowFooter hasProgressBar={false} />);
    const progressBar = container.querySelector('[role="progressbar"]');
    expect(progressBar).not.toBeInTheDocument();
  });

  it("renders secondButton when provided", () => {
    const secondButton = <Button>Next</Button>;
    render(<CreateFlowFooter secondButton={secondButton} />);
    const nextButton = screen.getByRole("button", { name: "Next" });
    expect(nextButton).toBeInTheDocument();
  });

  it("does not render secondButton when not provided", () => {
    render(<CreateFlowFooter onBackClick={() => {}} />);
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toHaveTextContent("Back");
  });

  it("reads out a line that appears while the page is open", () => {
    const { rerender } = render(<CreateFlowFooter message="" />);
    const line = screen.getByRole("status");
    expect(line).toBeEmptyDOMElement();
    rerender(
      <CreateFlowFooter
        message="No agreement yet for meetings."
        messageId="line"
        secondButton={<Button aria-describedby="line">Confirm</Button>}
      />,
    );
    expect(line).toHaveTextContent("No agreement yet for meetings.");
    expect(
      screen.getByRole("button", { name: "Confirm" }),
    ).toHaveAccessibleDescription("No agreement yet for meetings.");
  });

  it("has no line without a message", () => {
    render(<CreateFlowFooter />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("lines its buttons and progress bar up with the page margins", () => {
    const { container } = render(<CreateFlowFooter onBackClick={() => {}} />);
    const footer = screen.getByRole("contentinfo", {
      name: "Create Flow Footer",
    });
    expect(footer.className).toContain("pb-[env(safe-area-inset-bottom,0px)]");
    const columns = container.querySelector(".page-container");
    expect(columns).toContainElement(screen.getByRole("progressbar"));
    expect(columns).toContainElement(
      screen.getByRole("button", { name: "Back" }),
    );
  });
});
