"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { MAIN_CONTENT_ID } from "../../../lib/mainContent";
import { playMotion } from "../../../lib/motion";

const HOME_PATH = "/";

/**
 * Fades the new page in under a header that stays still. Home has a header of
 * its own, so to and from Home the header fades too. A first load does not fade.
 */
export default function PageFade() {
  const pathname = usePathname();
  const shownPathRef = useRef(pathname);

  useLayoutEffect(() => {
    const before = shownPathRef.current;
    if (before === pathname) return;
    shownPathRef.current = pathname;
    playMotion(document.getElementById(MAIN_CONTENT_ID), "motion-fade");
    if (before === HOME_PATH || pathname === HOME_PATH) {
      playMotion(document.querySelector("header"), "motion-fade");
    }
  }, [pathname]);

  return null;
}
