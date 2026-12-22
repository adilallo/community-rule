import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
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
    state: "unselected",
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
    disabledProps: { disabled: true, state: "disabled" },
  },
};

describe("Chip", () => {
  componentTestSuite<Props>(config);

  it("uses the visible label as the accessible name when ariaLabel is omitted", () => {
    render(<Chip label="Worker cooperative" state="unselected" />);
    expect(
      screen.getByRole("button", { name: "Worker cooperative" }),
    ).toHaveAttribute("aria-label", "Worker cooperative");
  });

  it("exposes aria-pressed false when unselected", () => {
    render(<Chip label="Worker cooperative" state="unselected" />);
    const chip = screen.getByRole("button", { name: "Worker cooperative" });
    expect(chip).toHaveAttribute("aria-pressed", "false");
    const mark = chip.querySelector("svg");
    expect(mark).not.toBeNull();
    expect(mark).toHaveClass("invisible");
  });

  it("paints unselected chips on the element so native button styles cannot win", () => {
    render(<Chip label="Worker cooperative" state="unselected" />);
    const chip = screen.getByRole("button", { name: "Worker cooperative" });
    expect(chip.style.color).toContain("--color-content-default-brand-primary");
    expect(chip.style.backgroundColor).toBe("transparent");
    expect(chip.style.borderColor).toContain(
      "--color-content-default-tertiary",
    );
  });

  it("exposes aria-pressed and a check mark when selected", () => {
    render(<Chip label="Worker cooperative" state="selected" />);
    const chip = screen.getByRole("button", { name: "Worker cooperative" });
    expect(chip).toHaveAttribute("aria-pressed", "true");
    expect(chip.querySelector("svg[aria-hidden]")).not.toBeNull();
  });

  it("lets size s labels wrap instead of clipping at a fixed 30px height", () => {
    render(
      <Chip
        label="A long chip label that must wrap at phone width"
        state="unselected"
        size="s"
      />,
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
    render(
      <Chip label="Signal" state="unselected" hasWarning />,
    );
    const chip = screen.getByRole("button", {
      name: "Signal, missing words",
    });
    expect(chip.querySelector("svg")).not.toBeNull();
  });

  it("gives Type to add a label, not only a placeholder", () => {
    render(<Chip label="" state="custom" />);
    const input = screen.getByRole("textbox", { name: "Type to add" });
    expect(input).toHaveAttribute("placeholder", "Type to add");
    expect(input).toHaveAccessibleName("Type to add");
  });
});
