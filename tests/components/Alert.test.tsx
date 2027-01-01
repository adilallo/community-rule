import React from "react";
import { describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Alert from "../../app/components/modals/Alert";
import { componentTestSuite } from "../utils/componentTestSuite";
import { renderWithProviders as render } from "../utils/test-utils";

// Drawings are empty in tests, so an icon says its name instead.
vi.mock("../../app/components/asset/icon", () => ({
  default: ({ name, className }: { name: string; className?: string }) => (
    <svg data-icon={name} className={className} aria-hidden="true" />
  ),
}));

type AlertProps = React.ComponentProps<typeof Alert>;

componentTestSuite<AlertProps>({
  component: Alert,
  name: "Alert",
  props: {
    title: "Alert title",
    description: "Alert description",
  } as AlertProps,
  requiredProps: ["title"],
  optionalProps: {
    description: "Optional description",
    status: "positive",
    type: "banner",
    size: "m",
  },
  primaryRole: "alert",
  testCases: {
    renders: true,
    accessibility: true,
    keyboardNavigation: false, // Alert is not directly keyboard navigable
    disabledState: false,
    errorState: false,
  },
});

describe("Alert dismiss control", () => {
  it("omits close button when onClose is absent", () => {
    render(<Alert title="T" description="D" />);
    expect(
      screen.queryByRole("button", { name: "Close" }),
    ).not.toBeInTheDocument();
  });

  it("renders close when onClose is provided", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Alert title="T" onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("omits close when hasTrailingIcon is false even if onClose exists", () => {
    const onClose = vi.fn();
    render(
      <Alert title="T" onClose={onClose} hasTrailingIcon={false} />,
    );
    expect(
      screen.queryByRole("button", { name: "Close" }),
    ).not.toBeInTheDocument();
  });

  it("draws a neutral alert as a banner even when a toast is asked for", () => {
    render(<Alert title="T" status="neutral" type="toast" />);
    expect(screen.getByRole("alert")).toHaveClass(
      "outline-[var(--color-content-invert-primary)]",
      "bg-transparent",
    );
    expect(screen.getByRole("alert")).not.toHaveClass(
      "rounded-t-[var(--radius-200)]",
    );
  });

  it("keeps a neutral alert's action as an edged button beside its text", () => {
    render(
      <Alert
        title="T"
        status="neutral"
        actionLabel="Log in"
        onAction={vi.fn()}
      />,
    );
    const action = screen.getByRole("button", { name: "Log in" });
    expect(action).toHaveClass(
      "button-xs",
      "md:button-s",
      "top-px",
      "outline-[var(--color-border-default-primary)]",
    );
    expect(action.parentElement).toContainElement(screen.getByText("T"));
    expect(action.parentElement).not.toHaveClass("flex-wrap", "flex-col");
  });

  it("makes a neutral alert's action a link when it has an address", () => {
    render(
      <Alert
        title="T"
        status="neutral"
        actionLabel="Open your Rule"
        actionHref="/create/completed"
      />,
    );
    const action = screen.getByRole("link", { name: "Open your Rule" });
    expect(action).toHaveAttribute("href", "/create/completed");
    expect(action).toHaveClass("button-xs", "md:button-s");
    expect(action).not.toHaveClass("top-px");
  });

  it("takes an address only on a neutral alert", () => {
    render(<Alert title="T" actionLabel="Open" actionHref="/create" />);
    expect(screen.queryByText("Open")).not.toBeInTheDocument();
  });

  it("is announced unless it is quiet", () => {
    const { rerender } = render(<Alert title="T" status="neutral" />);
    expect(screen.getByRole("alert")).toHaveTextContent("T");
    rerender(<Alert title="T" status="neutral" quiet />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByText("T")).toBeInTheDocument();
  });

  it.each(["toast", "banner"] as const)(
    "draws a positive %s in dark gray with a check in a circle",
    (type) => {
      const { container } = render(
        <Alert
          title="Link copied"
          description="Anyone with the link can read your Rule."
          status="positive"
          type={type}
          onClose={vi.fn()}
        />,
      );
      const alert = screen.getByRole("alert");
      expect(alert).toHaveClass("bg-[var(--color-surface-default-tertiary)]");
      if (type === "toast") {
        expect(alert).toHaveClass(
          "border-b-[var(--color-border-default-primary)]",
        );
      }
      expect(container.innerHTML).not.toContain("-positive-");
      const icons = [...container.querySelectorAll("svg")];
      expect(icons.map((icon) => icon.getAttribute("data-icon"))).toEqual([
        "check_circle",
        "close",
      ]);
      for (const icon of icons) {
        expect(icon).toHaveClass(
          "text-[var(--color-content-default-brand-primary)]",
        );
      }
    },
  );

  it("follows the page size unless a size is set", () => {
    const { rerender } = render(<Alert title="T" />);
    expect(screen.getByText("T")).toHaveClass("md:text-medium-label");
    rerender(<Alert title="T" size="s" />);
    expect(screen.getByText("T")).not.toHaveClass("md:text-medium-label");
  });

  it("runs a toast from edge to edge with its content on the page margins", () => {
    render(<Alert title="T" type="toast" status="warning" onClose={vi.fn()} />);
    const toast = screen.getByRole("alert");
    expect(toast).toHaveClass(
      "w-full",
      "rounded-t-[var(--radius-200)]",
      "border-b-[length:var(--border-large)]",
      "border-b-[var(--color-border-invert-warning-primary)]",
    );
    expect(toast).not.toHaveClass("page-container");
    expect(toast.firstElementChild).toHaveClass("page-container");
  });

  it("puts a toast's action beside the text and a banner's under it", () => {
    const { rerender } = render(
      <Alert title="T" type="toast" actionLabel="Undo" onAction={vi.fn()} />,
    );
    const row = () => screen.getByRole("button", { name: "Undo" }).parentElement;
    expect(row()).toHaveClass("justify-between");
    rerender(
      <Alert title="T" type="banner" actionLabel="Undo" onAction={vi.fn()} />,
    );
    expect(row()).toHaveClass("flex-col");
  });

  it("underlines a toast's action in the size of its message", () => {
    const { rerender } = render(
      <Alert title="Card removed" type="toast" actionLabel="Undo" onAction={vi.fn()} />,
    );
    const sizes = (el: HTMLElement) =>
      [...el.classList].filter((name) => /(^|:)text-[a-z-]+$/.test(name));
    const action = () => screen.getByRole("button", { name: "Undo" });
    expect(action()).toHaveClass("underline");
    expect(sizes(action())).not.toHaveLength(0);
    expect(sizes(action())).toEqual(sizes(screen.getByText("Card removed")));
    rerender(
      <Alert
        title="Card removed"
        description="It is back in the library."
        type="toast"
        actionLabel="Undo"
        onAction={vi.fn()}
      />,
    );
    expect(sizes(action())).toEqual(
      sizes(screen.getByText("It is back in the library.")),
    );
  });

  it("renders an action control when actionLabel and onAction are set", async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(
      <Alert
        title="Check your email"
        actionLabel="Resend"
        onAction={onAction}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Resend" }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
