"use client";

import type { ReactNode } from "react";
import { printPart } from "../../../../lib/printPart";
import { FOCUS } from "./focus";

/** Prints the element with the id in `target`, and nothing around it. */
export default function PrintPart({
  target,
  className = "",
  children,
}: {
  target: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        const part = document.getElementById(target);
        if (part) printPart(part);
      }}
      className={`print:hidden ${FOCUS} ${className}`}
    >
      {children}
    </button>
  );
}
