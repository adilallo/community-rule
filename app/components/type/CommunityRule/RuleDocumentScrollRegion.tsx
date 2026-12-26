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

function scrollStep(event: KeyboardEvent, scroller: Element) {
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

/** Where these keys already do something, such as move in a menu or a text. */
const OWN_KEYS =
  "dialog, [role='dialog'], [role='menu'], [role='listbox'], input, textarea, select, [contenteditable]";

/** The box that scrolls `start`: itself, or one around it. */
function scrollerOf(start: Element): Element | null {
  for (
    let box: Element | null = start;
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
 * skip-to-content, and those keys are passed on to the Rule from there. So are
 * they from a button in the header, where focus lands when a dialog closes.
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
      if (region.contains(focused)) return;
      // The team's Rule is itself a dialog, and its keys go to the Rule.
      const own = focused.closest(OWN_KEYS);
      if (own && !own.contains(region)) return;
      const pressesFocused = event.key === " " && !focused.contains(region);
      if (pressesFocused || scrollerOf(focused)) return;
      const scroller = scrollerOf(region);
      if (!scroller) return;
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
