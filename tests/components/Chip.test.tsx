import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import {
  componentTestSuite,
  type ComponentTestSuiteConfig,
} from "../utils/componentTestSuite";
import { renderWithProviders as render } from "../utils/test-utils";
import Chip from "../../app/components/controls/Chip";

type Props = React.ComponentProps<typeof Chip>;

const config: ComponentTestSuiteConfig<Props> = {
  component: Chip,
  name: "Chip",
  props: {
    label: "Worker cooperative",
    palette: "default",
    size: "m",
  } as Props,
  primaryRole: "button",
  testCases: {
    renders: true,
    accessibility: true,
    keyboardNavigation: true,
    disabledState: true,
  },
  states: {
    disabledProps: { disabled: true },
  },
};

describe("Chip", () => {
  componentTestSuite<Props>(config);

  it("uses the visible label as the accessible name when ariaLabel is omitted", () => {
    render(<Chip label="Worker cooperative" />);
    expect(
      screen.getByRole("button", { name: "Worker cooperative" }),
    ).toHaveAttribute("aria-label", "Worker cooperative");
  });

  it("exposes aria-pressed false when unselected", () => {
    render(<Chip label="Worker cooperative" />);
    const chip = screen.getByRole("button", { name: "Worker cooperative" });
    expect(chip).toHaveAttribute("aria-pressed", "false");
  });

  it("exposes aria-pressed when selected", () => {
    render(<Chip label="Worker cooperative" selected />);
    const chip = screen.getByRole("button", { name: "Worker cooperative" });
    expect(chip).toHaveAttribute("aria-pressed", "true");
  });

  it("holds no room for a check mark, picked or not", () => {
    render(
      <>
        <Chip label="Picked" selected />
        <Chip label="Unpicked" />
      </>,
    );
    for (const name of ["Picked", "Unpicked"]) {
      expect(
        screen.getByRole("button", { name }).querySelector("svg"),
      ).toBeNull();
    }
  });

  it("keeps a picked chip readable in a read-only list", () => {
    render(
      <>
        <Chip label="Picked" selected disabled />
        <Chip label="Unpicked" disabled />
      </>,
    );
    expect(screen.getByRole("button", { name: "Picked" })).toHaveClass(
      "bg-[var(--color-surface-invert-brand-primary)]",
    );
    expect(screen.getByRole("button", { name: "Unpicked" })).toHaveClass(
      "bg-[var(--color-surface-default-secondary)]",
    );
  });

  it("still answers a press while disabled, when its list asks for that", async () => {
    const onClick = vi.fn();
    render(
      <Chip label="Off" disabled pressableWhenDisabled onClick={onClick} />,
    );
    const chip = screen.getByRole("button", { name: "Off" });
    expect(chip).toHaveAttribute("aria-disabled", "true");
    expect(chip).toHaveClass("bg-[var(--color-surface-default-secondary)]");
    await userEvent.click(chip);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("shows the ring that matches its palette on focus", () => {
    render(
      <>
        <Chip label="Dark" />
        <Chip label="Light" palette="inverse" />
      </>,
    );
    expect(screen.getByRole("button", { name: "Dark" })).toHaveClass(
      "focus-visible:shadow-[var(--shadow-focus-default)]",
    );
    expect(screen.getByRole("button", { name: "Light" })).toHaveClass(
      "focus-visible:shadow-[var(--shadow-focus-invert)]",
    );
  });

  it("lets size s labels wrap instead of clipping at a fixed 30px height", () => {
    render(
      <Chip label="A long chip label that must wrap at phone width" size="s" />,
    );
    const chip = screen.getByRole("button", {
      name: "A long chip label that must wrap at phone width",
    });
    const classes = chip.className.split(/\s+/);
    expect(classes).not.toContain("h-[30px]");
    expect(classes).toContain("min-h-[30px]");
    expect(classes).toContain("h-auto");
  });

  it("shows a warning icon and names the missing words", () => {
    render(<Chip label="Signal" hasWarning />);
    const chip = screen.getByRole("button", {
      name: "Signal, missing words",
    });
    expect(chip.querySelector("svg")).not.toBeNull();
  });

  it("draws the warning at 21 in a small chip, without making it taller", () => {
    render(<Chip label="Signal" size="s" hasWarning />);
    const icon = screen
      .getByRole("button", { name: "Signal, missing words" })
      .querySelector("svg");
    expect(icon).toHaveAttribute("width", "21");
    expect(icon).toHaveAttribute("height", "21");
    expect(icon).toHaveClass("-my-[4px]", "mr-[var(--space-050)]");
  });

  it("gives Type to add a label, not only a placeholder", () => {
    render(<Chip label="" type="custom" />);
    const input = screen.getByRole("textbox", { name: "Type to add" });
    expect(input).toHaveAttribute("placeholder", "Type to add");
    expect(input).toHaveAccessibleName("Type to add");
  });

  it.each([
    ["s", "text-x-small-label"],
    ["m", "text-medium-label"],
  ] as const)("types in the style the %s chip keeps", (size, look) => {
    const { rerender } = render(<Chip label="" type="custom" size={size} />);
    expect(screen.getByRole("textbox")).toHaveClass(look);
    rerender(<Chip label="Tools" size={size} />);
    expect(screen.getByRole("button")).toHaveClass(look);
  });

  it("is a field with two buttons, not a button around them", async () => {
    const onCheck = vi.fn();
    const onClose = vi.fn();
    render(<Chip label="" type="custom" onCheck={onCheck} onClose={onClose} />);
    const names = screen
      .getAllByRole("button")
      .map((button) => button.getAttribute("aria-label"));
    expect(names).toEqual(["Confirm", "Close"]);
    expect(screen.getByRole("button", { name: "Confirm" })).toBeDisabled();

    const input = screen.getByRole("textbox", { name: "Type to add" });
    expect(input).toHaveFocus();
    await userEvent.type(input, "Land trust{Enter}");
    expect(onCheck).toHaveBeenCalledWith("Land trust", expect.anything());

    await userEvent.type(input, "{Escape}");
    expect(onClose).toHaveBeenCalled();
  });
});
