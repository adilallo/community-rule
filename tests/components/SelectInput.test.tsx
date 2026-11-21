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
});
