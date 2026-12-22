import { describe, expect, it } from "vitest";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders as render, screen } from "../utils/test-utils";
import AddCustomField from "../../app/components/controls/AddCustomField";

describe("AddCustomField tiles", () => {
  it("uses a two-column grid so labels stay in view at phone widths", () => {
    const { container } = render(<AddCustomField active />);
    const grid = container.querySelector(".grid");
    expect(grid?.className).toContain("grid-cols-2");
    expect(grid?.className).toContain("sm:grid-cols-4");
    expect(screen.getByRole("button", { name: /text/i })).toBeInTheDocument();
  });
});
