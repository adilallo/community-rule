import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  COPIED_MS,
  MOTION_MS,
  TOAST_MS,
  afterMotion,
  scrollToPlace,
} from "../../lib/motion";
import { mockReducedMotion } from "../utils/reducedMotion";

const css = readFileSync(resolve(__dirname, "../../app/tailwind.css"), "utf8");
const cssBeforeReducedMotion = css.split(
  "@media (prefers-reduced-motion: reduce)",
)[0];
const reducedMotionCss = css.slice(
  cssBeforeReducedMotion.length,
  css.indexOf("@utility motion-control"),
);

beforeEach(() => {
  vi.useFakeTimers();
  mockReducedMotion(false);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  document.body.innerHTML = "";
});

describe("motion times", () => {
  it.each(Object.entries(MOTION_MS))(
    "has the same %s in the CSS, and 0 with reduced motion",
    (name, ms) => {
      expect(cssBeforeReducedMotion).toContain(`--motion-${name}: ${ms}ms;`);
      expect(reducedMotionCss).toContain(`--motion-${name}: 0ms;`);
    },
  );

  it("stops every transition, animation and delay with reduced motion", () => {
    for (const property of [
      "animation-delay",
      "animation-duration",
      "transition-delay",
      "transition-duration",
    ]) {
      expect(reducedMotionCss).toContain(`${property}: 0s !important;`);
    }
  });

  it("keeps the reading times Dan approved", () => {
    expect(COPIED_MS).toBe(3000);
    expect(TOAST_MS).toBe(8000);
  });
});

describe("afterMotion", () => {
  it("waits for the named time", () => {
    const callback = vi.fn();
    afterMotion("wait", callback);
    vi.advanceTimersByTime(99);
    expect(callback).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(callback).toHaveBeenCalledOnce();
  });

  it("runs at once with reduced motion", () => {
    mockReducedMotion(true);
    const callback = vi.fn();
    afterMotion("arrive", callback);
    expect(callback).toHaveBeenCalledOnce();
  });

  it("can be cancelled", () => {
    const callback = vi.fn();
    afterMotion("wait", callback)();
    vi.runAllTimers();
    expect(callback).not.toHaveBeenCalled();
  });
});

describe("scrollToPlace", () => {
  /** A 200 tall box over 1000 of content, with the target 400 down. */
  function scrollBox() {
    const box = document.createElement("div");
    const target = document.createElement("p");
    box.style.overflowY = "auto";
    box.append(target);
    document.body.append(box);
    Object.defineProperties(box, {
      scrollHeight: { value: 1000 },
      clientHeight: { value: 200 },
    });
    box.scrollTo = vi.fn((options: ScrollToOptions) => {
      box.scrollTop = options.top ?? 0;
    }) as unknown as typeof box.scrollTo;
    box.getBoundingClientRect = () => ({ top: 50 }) as DOMRect;
    target.getBoundingClientRect = () =>
      ({ top: 450 - box.scrollTop }) as DOMRect;
    return { box, target };
  }

  it("ends with the element 24 below the top of its box, after 200 ms", () => {
    const { box, target } = scrollBox();
    scrollToPlace(target);
    vi.advanceTimersByTime(100);
    expect(box.scrollTop).toBeGreaterThan(188);
    expect(box.scrollTop).toBeLessThan(376);
    vi.advanceTimersByTime(140);
    expect(box.scrollTop).toBe(376);
  });

  it("goes there at once with reduced motion", () => {
    mockReducedMotion(true);
    const { box, target } = scrollBox();
    scrollToPlace(target, { gap: 0 });
    expect(box.scrollTop).toBe(400);
  });

  it("stops where it is when the reader scrolls", () => {
    const { box, target } = scrollBox();
    scrollToPlace(target);
    vi.advanceTimersByTime(60);
    window.dispatchEvent(new Event("wheel"));
    const stoppedAt = box.scrollTop;
    vi.advanceTimersByTime(300);
    expect(box.scrollTop).toBe(stoppedAt);
    expect(stoppedAt).toBeLessThan(376);
  });
});
