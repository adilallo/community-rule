import React from "react";
import { describe, it, expect, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import Button from "../../app/components/buttons/Button";
import {
  componentTestSuite,
  ComponentTestSuiteConfig,
} from "../utils/componentTestSuite";

type ButtonProps = React.ComponentProps<typeof Button>;

const baseProps: ButtonProps = {
  children: "Click me",
};

const config: ComponentTestSuiteConfig<ButtonProps> = {
  component: Button,
  name: "Button",
  props: baseProps,
  requiredProps: ["children"],
  optionalProps: {
    href: "/test",
    ariaLabel: "Accessible button",
  },
  primaryRole: "button",
  testCases: {
    renders: true,
    accessibility: true,
    keyboardNavigation: true,
    disabledState: true,
    errorState: false,
  },
  states: {
    disabledProps: { disabled: true },
  },
};

componentTestSuite<ButtonProps>(config);

// Pure presentational; no provider context needed.
describe("Button (behavioral tests)", () => {
  it("calls onClick when clicked", async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();

    render(<Button onClick={handleClick}>Click me</Button>);

    const button = screen.getByRole("button", { name: "Click me" });
    await user.click(button);

    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it("changes color but never size when pressed", () => {
    render(<Button buttonType="filled">Press me</Button>);

    const button = screen.getByRole("button", { name: "Press me" });
    expect(button).toHaveClass("touch-manipulation", "motion-control");
    expect(button.className).not.toContain("scale-");
    // The edge is drawn inside, so showing one on hover moves nothing.
    expect(button.className).toContain("outline-offset-[calc(var(--edge)*-1)]");
  });

  it("keeps a loading button focusable but ignores clicks", async () => {
    const user = userEvent.setup();
    const handleClick = vi.fn();
    render(
      <Button loading onClick={handleClick}>
        Send
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Send" });
    expect(button).toHaveAttribute("aria-busy", "true");
    expect(button).toBeEnabled();
    await user.tab();
    expect(button).toHaveFocus();
    await user.click(button);
    expect(handleClick).not.toHaveBeenCalled();
  });

  it("changes its word after 300 ms of work, and back at once", () => {
    vi.useFakeTimers();
    const button = (loading: boolean) => (
      <Button loading={loading} loadingText="Sending">
        Send
      </Button>
    );
    const { rerender } = render(button(false));
    const element = screen.getByRole("button");
    expect(element).toHaveAccessibleName("Send");

    rerender(button(true));
    act(() => vi.advanceTimersByTime(299));
    expect(element).toHaveAccessibleName("Send");
    act(() => vi.advanceTimersByTime(1));
    expect(element).toHaveAccessibleName("Sending");

    rerender(button(false));
    expect(element).toHaveAccessibleName("Send");

    rerender(button(true));
    expect(element).toHaveAccessibleName("Send");
    vi.useRealTimers();
  });

  it("fades only the change of word and leaves the color to the button", () => {
    render(<Button loadingText="Sending">Send</Button>);
    for (const word of ["Send", "Sending"]) {
      expect(screen.getByText(word)).toHaveClass(
        "motion-change",
        "[transition-property:opacity]",
      );
    }
    expect(screen.getByText("Send")).not.toHaveClass("opacity-0");
    expect(screen.getByText("Sending")).toHaveClass("opacity-0");
  });

  it("does not submit its form while loading", async () => {
    const user = userEvent.setup();
    const handleSubmit = vi.fn((event: React.FormEvent) =>
      event.preventDefault(),
    );
    render(
      <form onSubmit={handleSubmit}>
        <Button type="submit" loading>
          Send
        </Button>
      </form>,
    );

    await user.click(screen.getByRole("button", { name: "Send" }));
    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it("shows icons beside the label without changing its name", () => {
    render(
      <Button
        leadingIcon={<svg data-testid="leading" />}
        trailingIcon={<svg data-testid="trailing" />}
        hasTrailingIcon={false}
      >
        Copy link
      </Button>,
    );

    expect(screen.getByRole("button", { name: "Copy link" })).toContainElement(
      screen.getByTestId("leading"),
    );
    expect(screen.queryByTestId("trailing")).not.toBeInTheDocument();
  });

  it("renders as a link when href is provided", () => {
    render(
      <Button href="/learn" buttonType="filled" palette="default">
        Learn more
      </Button>,
    );

    const link = screen.getByRole("link", { name: "Learn more" });
    expect(link).toHaveAttribute("href", "/learn");
  });
});
