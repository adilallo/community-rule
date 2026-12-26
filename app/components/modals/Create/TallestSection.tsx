"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import CreateModalBody from "./CreateModalBody.container";
import type { CreateModalBodyProps } from "./CreateModalBody.types";
import { holdHeight } from "./dialogHeight";

/**
 * Gives a dialog the height of its tallest section from the start. Draws the
 * sections out of sight, measures them and takes them out again before the
 * browser paints.
 */
export function TallestSection({
  sections,
}: {
  sections: CreateModalBodyProps[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState(false);

  useLayoutEffect(() => {
    const box = ref.current;
    const dialog = box?.closest<HTMLElement>('[role="dialog"]');
    const shown = dialog?.querySelector<HTMLElement>(
      ":scope > [data-dialog-body]",
    );
    if (!box || !dialog || !shown) return;
    const tallest = Math.max(
      ...Array.from(
        box.querySelectorAll<HTMLElement>("[data-dialog-body]"),
        (section) => section.offsetHeight,
      ),
    );
    holdHeight(dialog, dialog.offsetHeight - shown.offsetHeight + tallest);
    setMeasured(true);
  }, [measured]);

  useEffect(() => {
    const measureAgain = () => setMeasured(false);
    window.addEventListener("resize", measureAgain);
    return () => window.removeEventListener("resize", measureAgain);
  }, []);

  if (measured) return null;
  return (
    <div ref={ref} inert className="invisible h-0 shrink-0 overflow-hidden">
      {sections.map((section, index) => (
        <CreateModalBody key={index} {...section} />
      ))}
      {/* The last body in a box has room for a missing bottom row. */}
      <div />
    </div>
  );
}
