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

export function scrollHashTargetIntoView(): boolean {
  const raw = window.location.hash.replace(/^#/, "");
  if (!raw) return false;
  let id = raw;
  try {
    id = decodeURIComponent(raw);
  } catch {
    /* keep raw */
  }
  if (!HASH_IDS.has(id)) return false;
  const el = document.getElementById(id);
  if (!el) return false;
  el.scrollIntoView({ block: "start", behavior: "instant" });
  if (typeof el.focus === "function") {
    el.focus({ preventScroll: true });
  }
  return true;
}

/**
 * Scrolls and focuses in-page hash targets after layout (images, late
 * sections), not only on first paint.
 */
export default function HashScroll() {
  const pathname = usePathname();

  useEffect(() => {
    let deadline = Date.now() + 2500;
    let cancelled = false;
    let landed = false;
    let userMoved = false;

    const tryScroll = () => {
      if (cancelled || landed || userMoved || Date.now() > deadline) return;
      if (scrollHashTargetIntoView()) {
        landed = true;
      }
    };

    const markUserMoved = () => {
      userMoved = true;
    };

    const resetAndScroll = () => {
      deadline = Date.now() + 2500;
      landed = false;
      userMoved = false;
      tryScroll();
    };

    tryScroll();
    window.addEventListener("hashchange", resetAndScroll);
    window.addEventListener("load", tryScroll);
    window.addEventListener("wheel", markUserMoved, { passive: true });
    window.addEventListener("touchmove", markUserMoved, { passive: true });

    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a");
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (!href?.includes("#")) return;
      window.setTimeout(resetAndScroll, 0);
      window.setTimeout(tryScroll, 400);
    };
    window.addEventListener("click", onClick, true);

    const images = Array.from(document.images);
    const onImg = () => tryScroll();
    images.forEach((img) => {
      if (!img.complete) img.addEventListener("load", onImg);
    });

    const t1 = window.setTimeout(tryScroll, 0);
    const t2 = window.setTimeout(tryScroll, 400);
    const t3 = window.setTimeout(tryScroll, 1200);

    return () => {
      cancelled = true;
      window.removeEventListener("hashchange", resetAndScroll);
      window.removeEventListener("load", tryScroll);
      window.removeEventListener("wheel", markUserMoved);
      window.removeEventListener("touchmove", markUserMoved);
      window.removeEventListener("click", onClick, true);
      images.forEach((img) => img.removeEventListener("load", onImg));
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [pathname]);

  return null;
}
