import "@testing-library/jest-dom/vitest";
import { describe, it, expect } from "vitest";
import SelectOption from "../../../app/components/controls/SelectOption";
import { renderWithProviders, screen } from "../../utils/test-utils";

describe("SelectOption", () => {
  it("renders option label", () => {
    renderWithProviders(
      <SelectOption selected={false}>Option one</SelectOption>,
    );

    const option = screen.getByRole("option", { name: "Option one" });
    expect(option).toBeInTheDocument();
    expect(option).toHaveClass("text-[var(--color-content-default-primary)]");
    expect(option).toHaveClass("min-h-11");
  });

  it("paints the picked row differently from the keyboard highlight", () => {
    renderWithProviders(
      <>
        <SelectOption selected>Picked</SelectOption>
        <SelectOption highlighted>Highlighted</SelectOption>
      </>,
    );
    const picked = screen.getByRole("option", { name: "Picked" });
    const highlighted = screen.getByRole("option", { name: "Highlighted" });
    expect(picked).toHaveClass("bg-[var(--color-surface-default-secondary)]");
    expect(picked).not.toHaveClass(
      "outline-[var(--color-border-invert-primary)]",
    );
    expect(highlighted).toHaveClass(
      "outline-[var(--color-border-invert-primary)]",
    );
    expect(highlighted).not.toHaveClass(
      "bg-[var(--color-surface-default-secondary)]",
    );
  });
});
