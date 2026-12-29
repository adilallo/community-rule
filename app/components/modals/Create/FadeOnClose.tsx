"use client";

import { useLayoutEffect, useRef } from "react";
import { afterMotion, prefersReducedMotion } from "../../../../lib/motion";

/** What would let a script, a label or a screen reader find the copy. */
const NOT_IN_A_COPY = [
  "id",
  "name",
  "role",
  "aria-live",
  "aria-modal",
  "aria-label",
  "aria-labelledby",
];

function leaveFadingCopy(overlay: HTMLElement): HTMLElement {
  const copy = overlay.cloneNode(true) as HTMLElement;
  const originals = [overlay, ...overlay.querySelectorAll("*")];
  const copies = [copy, ...copy.querySelectorAll("*")];
  copies.forEach((element) =>
    NOT_IN_A_COPY.forEach((name) => element.removeAttribute(name)),
  );
  copy.setAttribute("inert", "");
  copy.setAttribute("aria-hidden", "true");
  copy.classList.add("motion-leave");
  document.body.append(copy);
  originals.forEach(({ scrollTop }, index) => {
    if (scrollTop > 0) copies[index].scrollTop = scrollTop;
  });
  afterMotion("change", () => copy.remove());
  return copy;
}

/**
 * Put inside a dialog's outer box. React takes a closed dialog off the page at
 * once, so a copy of it fades out in its place.
 */
export function FadeOnClose() {
  const ref = useRef<HTMLSpanElement>(null);
  const copyRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    // Strict Mode cleans up once while the dialog is still open.
    copyRef.current?.remove();
    const overlay = ref.current?.parentElement;
    return () => {
      if (overlay && !prefersReducedMotion()) {
        copyRef.current = leaveFadingCopy(overlay);
      }
    };
  }, []);

  return <span ref={ref} hidden />;
}
