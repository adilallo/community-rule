import { act } from "@testing-library/react";

/** A `visualViewport` that can be resized and scrolled the way a phone keyboard does. */
export function installVisualViewport(height: number) {
  const listeners = new Map<string, Set<() => void>>();
  const viewport = {
    height,
    offsetTop: 0,
    scale: 1,
    addEventListener: (type: string, fn: () => void) => {
      const set = listeners.get(type) ?? new Set();
      set.add(fn);
      listeners.set(type, set);
    },
    removeEventListener: (type: string, fn: () => void) => {
      listeners.get(type)?.delete(fn);
    },
  };
  const original = window.visualViewport;
  Object.defineProperty(window, "visualViewport", {
    configurable: true,
    value: viewport,
  });
  return {
    change(
      event: "resize" | "scroll",
      next: Partial<Pick<typeof viewport, "height" | "offsetTop" | "scale">>,
    ) {
      act(() => {
        Object.assign(viewport, next);
        listeners.get(event)?.forEach((fn) => fn());
      });
    },
    restore() {
      Object.defineProperty(window, "visualViewport", {
        configurable: true,
        value: original,
      });
    },
  };
}
