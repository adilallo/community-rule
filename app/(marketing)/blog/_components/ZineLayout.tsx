import type { ReactNode } from "react";

/**
 * The columns every zine frame is drawn on: twelve of 74 with 24 between them
 * at 1280. Below `lg` everything is one column, as in the phone frames.
 */
export function ZineGrid({
  id,
  className = "",
  children,
}: {
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      id={id}
      className={`mx-auto grid w-full max-w-[1280px] grid-cols-1 px-5 md:px-8 lg:grid-cols-12 lg:gap-x-6 lg:px-10 lg2:px-16 ${className}`}
    >
      {children}
    </div>
  );
}
