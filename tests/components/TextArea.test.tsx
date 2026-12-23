import React from "react";
import { describe, it, expect } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import TextArea from "../../app/components/controls/TextArea";
import { componentTestSuite } from "../utils/componentTestSuite";
import { renderWithProviders } from "../utils/test-utils";

type TextAreaProps = React.ComponentProps<typeof TextArea>;

componentTestSuite<TextAreaProps>({
  component: TextArea,
  name: "TextArea",
  props: {
    label: "Description",
    value: "",
  } as TextAreaProps,
  requiredProps: ["label"],
  optionalProps: {
    placeholder: "Enter description",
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

describe("TextArea", () => {
  it("keeps a programmatic label when the visible header is off", () => {
    const { container } = renderWithProviders(
      <TextArea label="Community description" hasFormHeader={false} value="" />,
    );
    expect(
      screen.getByRole("textbox", { name: "Community description" }),
    ).toBeInTheDocument();
    expect(container.querySelector("label")).toHaveClass("sr-only");
  });

  it("opens as one row that can grow", () => {
    renderWithProviders(<TextArea label="Notes" value="Some text" />);
    const textarea = screen.getByRole("textbox", { name: "Notes" });
    expect(textarea).toHaveClass("field-area");
    expect(textarea).toHaveAttribute("rows", "1");
  });

  it("describes the field with its hint", () => {
    renderWithProviders(<TextArea label="Notes" value="" textHint="0/48" />);
    expect(
      screen.getByRole("textbox", { name: "Notes" }),
    ).toHaveAccessibleDescription("0/48");
  });

  it("marks the active edge on pointer focus, not on keyboard focus", () => {
    renderWithProviders(<TextArea label="Notes" value="" />);
    const textarea = screen.getByRole("textbox", { name: "Notes" });
    fireEvent.focus(textarea);
    expect(textarea).not.toHaveAttribute("data-active");
    fireEvent.mouseDown(textarea);
    expect(textarea).toHaveAttribute("data-active", "true");
    fireEvent.blur(textarea);
    expect(textarea).not.toHaveAttribute("data-active");
  });
});
