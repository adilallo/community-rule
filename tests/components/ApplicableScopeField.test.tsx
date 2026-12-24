import React from "react";
import { describe, it, expect, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import ApplicableScopeField from "../../app/(app)/create/components/ApplicableScopeField";
import { componentTestSuite } from "../utils/componentTestSuite";
import { renderWithProviders } from "../utils/test-utils";

type ApplicableScopeFieldProps = React.ComponentProps<
  typeof ApplicableScopeField
>;

componentTestSuite<ApplicableScopeFieldProps>({
  component: ApplicableScopeField,
  name: "ApplicableScopeField",
  props: {
    label: "Applicable Scope",
    addLabel: "Add Applicable Scope",
    scopes: ["Finance", "Operations"],
    selectedScopes: ["Finance"],
    onToggleScope: () => {},
    onAddScope: () => {},
  } as ApplicableScopeFieldProps,
  requiredProps: ["label", "addLabel"],
  optionalProps: {
    inputPlaceholder: "Enter scope",
  },
  primaryRole: "button",
  testCases: {
    renders: true,
    accessibility: true,
    keyboardNavigation: false,
    disabledState: false,
    errorState: false,
  },
});

describe("ApplicableScopeField behavior", () => {
  const baseProps: ApplicableScopeFieldProps = {
    label: "Applicable Scope",
    addLabel: "Add Applicable Scope",
    scopes: ["Finance", "Operations", "Product"],
    selectedScopes: ["Finance"],
    onToggleScope: () => {},
    onAddScope: () => {},
  };

  it("renders each scope as a chip", () => {
    renderWithProviders(<ApplicableScopeField {...baseProps} />);

    expect(screen.getByRole("button", { name: "Finance" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Operations" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Product" })).toBeInTheDocument();
  });

  it("calls onToggleScope when a chip is clicked", async () => {
    const user = userEvent.setup();
    const onToggleScope = vi.fn();
    renderWithProviders(
      <ApplicableScopeField {...baseProps} onToggleScope={onToggleScope} />,
    );

    await user.click(screen.getByRole("button", { name: "Operations" }));
    expect(onToggleScope).toHaveBeenCalledWith("Operations");
  });

  it("reveals the inline input when '+ Add' is clicked", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ApplicableScopeField {...baseProps} />);

    await user.click(screen.getByRole("button", { name: /Add Applicable Scope/i }));
    expect(
      screen.getByRole("textbox", { name: /Add Applicable Scope/i }),
    ).toBeInTheDocument();
  });

  it("calls onAddScope with trimmed value on Enter", async () => {
    const user = userEvent.setup();
    const onAddScope = vi.fn();
    renderWithProviders(
      <ApplicableScopeField {...baseProps} onAddScope={onAddScope} />,
    );

    await user.click(screen.getByRole("button", { name: /Add Applicable Scope/i }));
    const input = screen.getByRole("textbox", { name: /Add Applicable Scope/i });
    await user.type(input, "  People  {Enter}");

    expect(onAddScope).toHaveBeenCalledWith("People");
  });

  it("does not call onAddScope for duplicates already in scopes", async () => {
    const user = userEvent.setup();
    const onAddScope = vi.fn();
    renderWithProviders(
      <ApplicableScopeField {...baseProps} onAddScope={onAddScope} />,
    );

    await user.click(screen.getByRole("button", { name: /Add Applicable Scope/i }));
    const input = screen.getByRole("textbox", { name: /Add Applicable Scope/i });
    await user.type(input, "Finance{Enter}");

    expect(onAddScope).not.toHaveBeenCalled();
  });

  it("dismisses the inline input on Escape without calling onAddScope", async () => {
    const user = userEvent.setup();
    const onAddScope = vi.fn();
    renderWithProviders(
      <ApplicableScopeField {...baseProps} onAddScope={onAddScope} />,
    );

    await user.click(screen.getByRole("button", { name: /Add Applicable Scope/i }));
    const input = screen.getByRole("textbox", { name: /Add Applicable Scope/i });
    await user.type(input, "People{Escape}");

    expect(onAddScope).not.toHaveBeenCalled();
    expect(
      screen.queryByRole("textbox", { name: /Add Applicable Scope/i }),
    ).not.toBeInTheDocument();
  });

  it("names the group of scopes by its label", () => {
    renderWithProviders(<ApplicableScopeField {...baseProps} />);

    expect(
      screen.getByRole("group", { name: "Applicable Scope" }),
    ).toBeInTheDocument();
  });

  it("offers a tip only when it has one, and keeps the group's name", () => {
    const { rerender } = renderWithProviders(
      <ApplicableScopeField {...baseProps} />,
    );
    expect(
      screen.queryByRole("button", { name: /about applicable scope/i }),
    ).not.toBeInTheDocument();

    rerender(<ApplicableScopeField {...baseProps} tip="Where it applies." />);
    expect(
      screen.getByRole("button", { name: /about applicable scope/i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Applicable Scope" }),
    ).toBeInTheDocument();
  });

  it("exposes selected state on chips and keeps unselected chips enabled", () => {
    renderWithProviders(<ApplicableScopeField {...baseProps} />);

    const selected = screen.getByRole("button", { name: "Finance" });
    const unselected = screen.getByRole("button", {
      name: "Operations",
    });

    expect(selected).toHaveAttribute("aria-pressed", "true");
    expect(selected).toBeEnabled();
    expect(unselected).toHaveAttribute("aria-pressed", "false");
    expect(unselected).toBeEnabled();
  });

  it("uses a real disabled state when readOnly", () => {
    renderWithProviders(<ApplicableScopeField {...baseProps} readOnly />);

    expect(
      screen.getByRole("button", { name: "Finance" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Operations" }),
    ).toBeDisabled();
    expect(
      screen.queryByRole("button", { name: /Add Applicable Scope/i }),
    ).not.toBeInTheDocument();
  });

  it("says Optional beside the label only when asked", () => {
    const { rerender } = renderWithProviders(
      <ApplicableScopeField {...baseProps} />,
    );
    expect(screen.queryByText(/optional/i)).not.toBeInTheDocument();
    rerender(<ApplicableScopeField {...baseProps} optional />);
    expect(screen.getByText(/optional/i)).toBeInTheDocument();
  });
});
