"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { MAIN_CONTENT_ID } from "../../../lib/mainContent";

const HOME_PATH = "/";

function fadeIn(element: Element | null) {
  if (!element) return;
  element.classList.remove("motion-fade");
  // Without a layout in between, the browser does not start the fade again.
  element.getBoundingClientRect();
  element.classList.add("motion-fade");
}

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
    fadeIn(document.getElementById(MAIN_CONTENT_ID));
    if (before === HOME_PATH || pathname === HOME_PATH) {
      fadeIn(document.querySelector("header"));
    }
  }, [pathname]);

  return null;
}
