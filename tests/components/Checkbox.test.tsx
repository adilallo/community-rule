import React from "react";
import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import Checkbox from "../../app/components/controls/Checkbox";
import { componentTestSuite } from "../utils/componentTestSuite";
import { renderWithProviders as render } from "../utils/test-utils";

type CheckboxProps = React.ComponentProps<typeof Checkbox>;

componentTestSuite<CheckboxProps>({
  component: Checkbox,
  name: "Checkbox",
  props: {
    label: "Test checkbox",
  } as CheckboxProps,
  requiredProps: ["label"],
  optionalProps: {
    value: "test",
  },
  primaryRole: "checkbox",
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
});

describe("Checkbox subtext", () => {
  it("points aria-describedby at the subtext", () => {
    render(
      <Checkbox
        label="We pay some people"
        subtext="Wages or salary, including worker-owners on payroll."
      />,
    );
    const box = screen.getByRole("checkbox", { name: "We pay some people" });
    const describedBy = box.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    expect(document.getElementById(describedBy!)).toHaveTextContent(
      "Wages or salary, including worker-owners on payroll.",
    );
  });
});
