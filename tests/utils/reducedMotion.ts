import { vi } from "vitest";

/**
 * Turns the "reduce motion" setting on or off. The shared mock answers yes to
 * every such question, so a test that needs motion has to turn it off.
 */
export function mockReducedMotion(reduced: boolean): void {
  vi.spyOn(window, "matchMedia").mockImplementation(
    (query: string) =>
      ({
        matches: query.includes("prefers-reduced-motion") && reduced,
        media: query,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }) as unknown as MediaQueryList,
  );
}
