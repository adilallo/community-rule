"use client";

import type { ReactNode } from "react";
import { keptWords } from "../../../../lib/keptPart";
import { FOCUS } from "./focus";

/** Empties one part and moves to its first field, in the element with the id in `target`. */
export default function ClearPart({
  part,
  target,
  className = "",
  children,
}: {
  part: string;
  target: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        keptWords(part).clear();
        document
          .getElementById(target)
          ?.querySelector<HTMLElement>("textarea, input")
          ?.focus();
      }}
      className={`print:hidden ${FOCUS} ${className}`}
    >
      {children}
    </button>
  );
}
