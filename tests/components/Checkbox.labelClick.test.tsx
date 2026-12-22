import { describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { renderWithProviders as render, screen } from "../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import Checkbox from "../../app/components/controls/Checkbox";

describe("Checkbox label click", () => {
  it("toggles once when the label text is clicked", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Checkbox label="Share agreement" checked={false} onChange={onChange} />,
    );

    const boxes = screen.getAllByRole("checkbox", { name: "Share agreement" });
    expect(boxes).toHaveLength(1);
    expect(boxes[0]).not.toBeChecked();

    await user.click(screen.getByText("Share agreement"));

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]?.[0]?.checked).toBe(true);
  });

  it("draws a filled check path inside a 16px icon when checked", () => {
    const { container } = render(
      <Checkbox label="Share agreement" checked />,
    );
    const glyph = container.querySelector('svg[width="16"][height="16"]');
    expect(glyph).not.toBeNull();
    expect(glyph?.querySelector("path[fill]")).not.toBeNull();
    expect(glyph?.querySelector("polyline")).toBeNull();
  });
});
