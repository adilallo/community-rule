import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";
import YourTurn from "../../app/components/sections/YourTurn";
import { renderWithProviders } from "../utils/test-utils";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/",
  useSearchParams: () => new URLSearchParams(),
}));

describe("About, Your turn", () => {
  it("shows no placeholder box", () => {
    const { container } = renderWithProviders(<YourTurn />);
    expect(container.querySelector('[class*="border-dashed"]')).toBeNull();
  });

  it("draws four color bars", () => {
    const { container } = renderWithProviders(<YourTurn />);
    expect(
      container.querySelectorAll('[aria-hidden] > span[class*="bg-"]'),
    ).toHaveLength(4);
  });
});
