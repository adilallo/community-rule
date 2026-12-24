import "@testing-library/jest-dom/vitest";
import { describe, expect, it } from "vitest";
import WorkshopHero from "../../app/components/sections/WorkshopHero";
import { renderWithProviders, screen } from "../utils/test-utils";

describe("Workshops hero", () => {
  it("opens the kit in a new tab and says so", () => {
    renderWithProviders(<WorkshopHero />);
    expect(
      screen.getByText(
        /The kit is free for volunteer-run groups\. Any member can run it\./,
      ),
    ).toBeVisible();
    const link = screen.getByRole("link", { name: /get the kit.*new tab/i });
    expect(link).toHaveAttribute("href", "/kit");
    expect(link).toHaveAttribute("target", "_blank");
  });
});
