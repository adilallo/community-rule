import React from "react";
import { describe, it, expect } from "vitest";
import { fireEvent } from "@testing-library/react";
import { renderWithProviders as render } from "../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import TextInput from "../../app/components/controls/TextInput";
import { componentTestSuite } from "../utils/componentTestSuite";

type TextInputProps = React.ComponentProps<typeof TextInput>;

componentTestSuite<TextInputProps>({
  component: TextInput,
  name: "TextInput",
  props: {
    label: "Test text input",
  } as TextInputProps,
  requiredProps: ["label"],
  optionalProps: {
    placeholder: "Enter value",
    inputSize: "medium",
  },
  primaryRole: "textbox",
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

describe("TextInput", () => {
  it("is 44px tall at every width by default", () => {
    const { container } = render(<TextInput label="Test" />);
    const input = container.querySelector("input");
    expect(input).toHaveClass("h-11");
    expect(input).not.toHaveClass("h-10");
  });

  it("stays 40px at every width when small", () => {
    const { container } = render(<TextInput label="Test" inputSize="small" />);
    const input = container.querySelector("input");
    expect(input).toHaveClass("h-10");
    expect(input).not.toHaveClass("h-11");
  });

  it("forwards maxLength to the native input", () => {
    const { container } = render(
      <TextInput label="Test" maxLength={200} />,
    );
    const input = container.querySelector("input");
    expect(input).toHaveAttribute("maxLength", "200");
  });

  it("keeps a programmatic label when the visible header is off", () => {
    const { getByRole, container } = render(
      <TextInput label="Community name" hasFormHeader={false} />,
    );
    expect(getByRole("textbox", { name: "Community name" })).toBeInTheDocument();
    expect(container.querySelector("label")).toHaveClass("sr-only");
  });

  it("forwards autocomplete, inputMode, required, and form", () => {
    const { container } = render(
      <TextInput
        label="Email address"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        form="create-flow-community-save"
      />,
    );
    const input = container.querySelector("input");
    expect(input).toHaveAttribute("autocomplete", "email");
    expect(input).toHaveAttribute("inputmode", "email");
    expect(input).toBeRequired();
    expect(input).toHaveAttribute("form", "create-flow-community-save");
  });

  it("marks the active edge on pointer focus, not on keyboard focus", () => {
    const { container } = render(<TextInput label="Email address" />);
    const input = container.querySelector("input")!;
    fireEvent.focus(input);
    expect(input).not.toHaveAttribute("data-active");
    fireEvent.mouseDown(input);
    expect(input).toHaveAttribute("data-active", "true");
    fireEvent.blur(input);
    expect(input).not.toHaveAttribute("data-active");
  });

  it("describes the field with its hint", () => {
    const { getByRole } = render(
      <TextInput label="Email address" error textHint="Enter an email" />,
    );
    const input = getByRole("textbox", { name: "Email address" });
    expect(input).toHaveAccessibleDescription("Enter an email");
    expect(input).toBeInvalid();
  });

  it("keeps read-only values at full contrast", () => {
    const { container } = render(
      <TextInput
        label="Share link"
        value="communityrule.info/r/k7f2-9qxm"
        readOnly
      />,
    );
    const input = container.querySelector("input");
    expect(input).toHaveAttribute("readonly");
    expect(input).not.toBeDisabled();
    expect(container.querySelector(".opacity-40")).not.toBeInTheDocument();
  });
});
