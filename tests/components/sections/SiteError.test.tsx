import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderWithProviders as render, screen } from "../../utils/test-utils";
import SiteError from "../../../app/components/sections/SiteError";

describe("SiteError", () => {
  it("says what happened, in the page and in the tab", () => {
    render(<SiteError onRetry={vi.fn()} />);
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Something went wrong. Try again.",
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Something went wrong. Try again.",
    );
    expect(document.title).toBe("Something went wrong. Try again.");
  });

  it("offers another try and a way home", async () => {
    const onRetry = vi.fn();
    render(<SiteError onRetry={onRetry} />);
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "Go back home" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
