import type { ReactNode } from "react";

/**
 * The columns every zine frame is drawn on: twelve of 74 with 24 between them
 * at 1280. Below `lg` everything is one column, as in the phone frames.
 */
export function ZineGrid({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`mx-auto grid w-full max-w-[1280px] grid-cols-1 px-5 lg:grid-cols-12 lg:gap-x-6 lg:px-10 lg2:px-16 ${className}`}
    >
      {children}
    </div>
  );
}

/**
 * A button that belongs to a drawing. It does nothing, so a screen reader never
 * hears of it.
 */
export function DrawnButton({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      aria-hidden="true"
      className={`flex h-11 items-center justify-center leading-6 select-none ${className}`}
    >
      {children}
    </span>
  );
}
