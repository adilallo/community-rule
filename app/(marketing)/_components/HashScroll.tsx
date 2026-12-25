"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import {
  ASK_ORGANIZER_HASH,
  HOW_IT_WORKS_SIX_THINGS_ID,
} from "../../../lib/sharePaths";
import { WORKSHOP_SIGNUP_ANCHOR_ID } from "../../../lib/workshopSignup";

const HASH_IDS = new Set([
  ASK_ORGANIZER_HASH,
  "faq",
  HOW_IT_WORKS_SIX_THINGS_ID,
  WORKSHOP_SIGNUP_ANCHOR_ID,
]);

/** Late sections and pictures keep changing the page's height this long. */
const SETTLE_MS = 10_000;

function hashTarget(): HTMLElement | null {
  const raw = window.location.hash.replace(/^#/, "");
  if (!raw) return null;
  let id = raw;
  try {
    id = decodeURIComponent(raw);
  } catch {
    /* keep raw */
  }
  return HASH_IDS.has(id) ? document.getElementById(id) : null;
}

function isInPlace(el: HTMLElement): boolean {
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  return Math.abs(el.getBoundingClientRect().top - margin) <= 1;
}

export function scrollHashTargetIntoView(): boolean {
  const el = hashTarget();
  if (!el) return false;
  el.scrollIntoView({ block: "start", behavior: "instant" });
  el.focus({ preventScroll: true });
  return true;
}

/**
 * Scrolls to and focuses in-page hash targets, and keeps the target in place
 * while the page above it still grows or shrinks. Stops for good as soon as
 * the reader scrolls, taps or types.
 */
export default function HashScroll() {
  const pathname = usePathname();

  useEffect(() => {
    let deadline = Date.now() + SETTLE_MS;
    let landedOn: HTMLElement | null = null;
    let userMoved = false;

    const settle = () => {
      if (userMoved || Date.now() > deadline) return;
      const el = hashTarget();
      if (!el) return;
      if (el !== landedOn) {
        landedOn = el;
        scrollHashTargetIntoView();
      } else if (!isInPlace(el)) {
        el.scrollIntoView({ block: "start", behavior: "instant" });
      }
    };

    const markUserMoved = () => {
      userMoved = true;
    };

    const restart = () => {
      deadline = Date.now() + SETTLE_MS;
      landedOn = null;
      userMoved = false;
      settle();
    };

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const href = target.closest("a")?.getAttribute("href");
      if (!href?.includes("#")) return;
      timers.push(
        window.setTimeout(restart, 0),
        window.setTimeout(settle, 400),
      );
    };

    settle();
    const timers = [0, 400, 1200].map((ms) => window.setTimeout(settle, ms));
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(settle);
    observer?.observe(document.body);

    window.addEventListener("hashchange", restart);
    window.addEventListener("load", settle);
    window.addEventListener("click", onClick, true);
    const moves = ["wheel", "touchmove", "pointerdown", "keydown"] as const;
    moves.forEach((type) =>
      window.addEventListener(type, markUserMoved, { passive: true }),
    );

    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      observer?.disconnect();
      window.removeEventListener("hashchange", restart);
      window.removeEventListener("load", settle);
      window.removeEventListener("click", onClick, true);
      moves.forEach((type) => window.removeEventListener(type, markUserMoved));
    };
  }, [pathname]);

  return null;
}
