/** The same times as `--motion-*` in `app/tailwind.css`, in milliseconds. */
export const MOTION_MS = {
  press: 80,
  pointer: 120,
  change: 150,
  arrive: 200,
  wait: 100,
} as const;

export type MotionTime = keyof typeof MOTION_MS;

/** How long "Copied" stays. A reading time, so reduced motion keeps it. */
export const COPIED_MS = 3000;

/** How long a plain toast stays. A reading time, so reduced motion keeps it. */
export const TOAST_MS = 8000;

/**
 * How long a second tap may follow the first and still belong to it. Reduced
 * motion keeps it, because nobody taps faster for it.
 */
export const DOUBLE_TAP_MS = 350;

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Runs `callback` once a motion is over, or at once with reduced motion.
 * In a component use `useAfterMotion`, which also cancels on unmount.
 *
 * @returns Cancels the wait.
 */
export function afterMotion(
  time: MotionTime,
  callback: () => void,
): () => void {
  if (prefersReducedMotion()) {
    callback();
    return () => {};
  }
  const timer = window.setTimeout(callback, MOTION_MS[time]);
  return () => window.clearTimeout(timer);
}

/**
 * Plays an arriving motion, such as `motion-fade`, on something that is already
 * on the page. A class that is only left on it plays once.
 */
export function playMotion(element: Element | null, motionClass: string): void {
  if (!element) return;
  element.classList.remove(motionClass);
  // Without a layout in between, the browser does not start it again.
  element.getBoundingClientRect();
  element.classList.add(motionClass);
}

/** `--ease-arrive`: the height of `cubic-bezier(0, 0, .2, 1)` at `progress`. */
export function easeArrive(progress: number): number {
  let low = 0;
  let high = 1;
  for (let step = 0; step < 20; step += 1) {
    const s = (low + high) / 2;
    if (0.6 * (1 - s) * s * s + s * s * s < progress) low = s;
    else high = s;
  }
  return 3 * (1 - high) * high * high + high * high * high;
}

function scrollContainerOf(element: Element): Element {
  const page = document.scrollingElement ?? document.documentElement;
  for (let box = element.parentElement; box; box = box.parentElement) {
    if (box === document.body || box === page) break;
    if (
      /auto|scroll/.test(getComputedStyle(box).overflowY) &&
      box.scrollHeight > box.clientHeight
    ) {
      return box;
    }
  }
  return page;
}

const READER_MOVES = ["wheel", "touchstart", "pointerdown", "keydown"] as const;

let stopScrolling = () => {};

/**
 * Scrolls the box around `element` until it stands `gap` below the box's top.
 * Stops when the reader scrolls, taps or types, and when called again.
 */
export function scrollToPlace(
  element: Element,
  { gap = 24 }: { gap?: number } = {},
): void {
  stopScrolling();
  const box = scrollContainerOf(element);
  const boxTop =
    box === document.scrollingElement ? 0 : box.getBoundingClientRect().top;
  const from = box.scrollTop;
  const wanted = from + element.getBoundingClientRect().top - boxTop - gap;
  const to = Math.max(0, Math.min(wanted, box.scrollHeight - box.clientHeight));

  if (prefersReducedMotion()) {
    box.scrollTo({ top: to, behavior: "instant" });
    return;
  }

  let frame = 0;
  const start = performance.now();
  const step = (now: number) => {
    const progress = Math.min(1, Math.max(0, now - start) / MOTION_MS.arrive);
    box.scrollTo({
      top: from + (to - from) * easeArrive(progress),
      behavior: "instant",
    });
    if (progress < 1) frame = requestAnimationFrame(step);
    else stopScrolling();
  };
  stopScrolling = () => {
    cancelAnimationFrame(frame);
    READER_MOVES.forEach((type) =>
      window.removeEventListener(type, stopScrolling, true),
    );
    stopScrolling = () => {};
  };
  READER_MOVES.forEach((type) =>
    window.addEventListener(type, stopScrolling, {
      capture: true,
      passive: true,
    }),
  );
  frame = requestAnimationFrame(step);
}
