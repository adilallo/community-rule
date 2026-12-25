"use client";

import {
  useEffect,
  useRef,
  type HTMLAttributes,
  type ReactNode,
} from "react";

const ARROW_STEP = 40;

/** Leaves a few lines of the last screen in view, as browsers do. */
const PAGE_SHARE = 0.875;

function scrollStep(event: KeyboardEvent, scroller: HTMLElement) {
  const page = scroller.clientHeight * PAGE_SHARE;
  if (event.key === " ") return event.shiftKey ? -page : page;
  if (event.shiftKey) return null;
  switch (event.key) {
    case "PageDown":
      return page;
    case "PageUp":
      return -page;
    case "ArrowDown":
      return ARROW_STEP;
    case "ArrowUp":
      return -ARROW_STEP;
    case "End":
      return scroller.scrollHeight;
    case "Home":
      return -scroller.scrollHeight;
    default:
      return null;
  }
}

/** The box that scrolls the Rule: this region, or below `lg` one around it. */
function scrollerOf(region: HTMLElement): HTMLElement | null {
  for (
    let box: HTMLElement | null = region;
    box && box !== document.body;
    box = box.parentElement
  ) {
    if (
      box.scrollHeight > box.clientHeight &&
      /auto|scroll/.test(getComputedStyle(box).overflowY)
    ) {
      return box;
    }
  }
  return null;
}

/**
 * Named, keyboard-focusable scrollport for a finished Rule (WCAG 2.1.1).
 * The Rule scrolls inside a box, so a browser ignores Page Down, Space and End
 * until something in that box has focus. Focus stays at the top of the page for
 * skip-to-content, and those keys are passed on to the Rule from there.
 */
export function RuleDocumentScrollRegion({
  label,
  className,
  children,
  ...rest
}: {
  label: string;
  className?: string;
  children: ReactNode;
} & HTMLAttributes<HTMLDivElement>) {
  const regionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const region = regionRef.current;
      if (!region || event.defaultPrevented) return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const focused = document.activeElement ?? document.body;
      if (focused === region || !focused.contains(region)) return;
      const scroller = scrollerOf(region);
      if (!scroller || scroller.contains(focused)) return;
      const step = scrollStep(event, scroller);
      if (step === null) return;
      event.preventDefault();
      scroller.scrollBy({ top: step });
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div
      {...rest}
      ref={regionRef}
      role="region"
      aria-label={label}
      tabIndex={0}
      className={`outline-none focus-visible:shadow-[var(--shadow-focus-default)] ${className ?? ""}`.trim()}
    >
      {children}
    </div>
  );
}
