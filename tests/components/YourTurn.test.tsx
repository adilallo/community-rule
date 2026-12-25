import "@testing-library/jest-dom/vitest";
import { screen } from "@testing-library/react";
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

  it("reads the crossed out sentence as one image", () => {
    renderWithProviders(<YourTurn />);
    const art = screen.getByRole("img", {
      name: "Whoever set up the group chat decides is crossed out and Members decide is written under it",
    });
    const words = art.querySelectorAll("p");
    expect(Array.from(words, (line) => line.textContent?.trim())).toEqual([
      "Whoever set up",
      "the group chat",
      "decides",
      "Members decide",
    ]);
    for (const line of words) {
      expect(line.closest("[aria-hidden]")).not.toBeNull();
    }
    expect(
      art.querySelectorAll('span[class*="absolute"][class*="bg-"]'),
    ).toHaveLength(7);
  });
});
