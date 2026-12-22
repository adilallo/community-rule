import "@testing-library/jest-dom/vitest";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import SelectInput from "../../app/components/controls/SelectInput";
import { componentTestSuite } from "../utils/componentTestSuite";
import { renderWithProviders, screen } from "../utils/test-utils";

type SelectInputProps = React.ComponentProps<typeof SelectInput>;

componentTestSuite<SelectInputProps>({
  component: SelectInput,
  name: "SelectInput",
  props: {
    labelText: "Test Select Input",
    showLabel: true,
    placeholder: "Select an option",
    options: [
      { value: "option1", label: "Option 1" },
      { value: "option2", label: "Option 2" },
    ],
  } as SelectInputProps,
  requiredProps: ["options"],
  optionalProps: {},
  primaryRole: "button",
  testCases: {
    renders: true,
    accessibility: true,
    keyboardNavigation: true,
    disabledState: true,
    errorState: true,
  },
  states: {
    disabledProps: { disabled: true },
    errorProps: { error: true },
  },
});

describe("SelectInput listbox keyboard", () => {
  it("moves between options with arrows and picks with Enter", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <SelectInput
        labelText="Who can read"
        showLabel
        value="option1"
        onChange={onChange}
        options={[
          { value: "option1", label: "Option 1" },
          { value: "option2", label: "Option 2" },
        ]}
      />,
    );

    const trigger = screen.getByRole("button", { name: /Who can read/i });
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    expect(await screen.findByRole("option", { name: "Option 1" })).toBeVisible();
    expect(screen.getByRole("option", { name: "Option 2" })).toBeVisible();
    await user.keyboard("{ArrowDown}{Enter}");
    expect(onChange).toHaveBeenCalledWith({
      target: { value: "option2", text: "Option 2" },
    });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("closes the listbox when focus leaves the trigger", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <>
        <SelectInput
          labelText="Who can read"
          showLabel
          value="option1"
          options={[
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ]}
        />
        <button type="button">Next</button>
      </>,
    );

    const trigger = screen.getByRole("button", { name: /Who can read/i });
    await user.click(trigger);
    expect(await screen.findByRole("listbox")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("Escape closes the listbox and does not reach document listeners", async () => {
    const user = userEvent.setup();
    const onDocumentKeyDown = vi.fn();
    document.addEventListener("keydown", onDocumentKeyDown);
    renderWithProviders(
      <SelectInput
        labelText="Who can read"
        showLabel
        value="option1"
        options={[
          { value: "option1", label: "Option 1" },
          { value: "option2", label: "Option 2" },
        ]}
      />,
    );

    const trigger = screen.getByRole("button", { name: /Who can read/i });
    trigger.focus();
    await user.keyboard("{ArrowDown}");
    expect(await screen.findByRole("listbox")).toBeVisible();
    onDocumentKeyDown.mockClear();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(onDocumentKeyDown).not.toHaveBeenCalled();
    document.removeEventListener("keydown", onDocumentKeyDown);
  });

  it("selects an option that is clicked", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <SelectInput
        labelText="Who can read"
        showLabel
        value="option1"
        onChange={onChange}
        options={[
          { value: "option1", label: "Option 1" },
          { value: "option2", label: "Option 2" },
        ]}
      />,
    );

    await user.click(screen.getByRole("button", { name: /Who can read/i }));
    await user.click(await screen.findByRole("option", { name: "Option 2" }));
    expect(onChange).toHaveBeenCalledWith({
      target: { value: "option2", text: "Option 2" },
    });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("keeps aria-activedescendant on the listbox, not the button", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <>
        <p id="who-can-read">Who can read this Rule</p>
        <SelectInput
          labelledBy="who-can-read"
          showLabel={false}
          value="option1"
          options={[
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ]}
        />
      </>,
    );
    const trigger = screen.getByRole("button", { name: /who can read/i });
    expect(trigger).toHaveClass("h-[44px]");
    expect(trigger).not.toHaveAttribute("aria-activedescendant");
    await user.click(trigger);
    const listbox = await screen.findByRole("listbox", {
      name: "Who can read this Rule",
    });
    expect(listbox).toHaveAttribute("aria-activedescendant");
    expect(trigger).not.toHaveAttribute("aria-activedescendant");
  });

  it("paints disabled text without fading the field to 40%", () => {
    renderWithProviders(
      <SelectInput
        labelText="Who can read"
        showLabel
        disabled
        value="option1"
        options={[{ value: "option1", label: "Option 1" }]}
      />,
    );
    const trigger = screen.getByRole("button", { name: /Who can read/i });
    expect(trigger).toBeDisabled();
    expect(trigger).toHaveClass("text-[var(--color-content-invert-tertiary)]");
    expect(trigger).not.toHaveClass("opacity-40");
  });

  it("keeps the listbox inside an open dialog", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <div role="dialog" aria-modal="true" aria-label="Share">
        <SelectInput
          labelledBy="who-can-read"
          showLabel={false}
          value="option1"
          options={[
            { value: "option1", label: "Option 1" },
            { value: "option2", label: "Option 2" },
          ]}
        />
        <p id="who-can-read">Who can read</p>
      </div>,
    );

    await user.click(screen.getByRole("button", { name: /who can read/i }));
    const listbox = await screen.findByRole("listbox");
    expect(screen.getByRole("dialog").contains(listbox)).toBe(true);
  });
});
