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
});
