"use client";

import HeaderLockup from "../../type/HeaderLockup";
import type { CreateModalBodyViewProps } from "./CreateModalBody.types";

export function CreateModalBodyView({
  title,
  description,
  titleId,
  header,
  children,
  hasMore,
  endRef,
}: CreateModalBodyViewProps) {
  const heading =
    header ??
    (title || description ? (
      <HeaderLockup
        title={title ?? ""}
        description={description}
        justification="left"
        size="M"
        titleId={titleId}
        className="pt-0 pb-0 [&_h1]:text-balance"
      />
    ) : null);

  return (
    <div
      className="peer/body relative flex min-h-0 flex-1 flex-col last:pb-4 md:last:pb-5 group-data-short/dialog:shrink-0 group-data-short/dialog:basis-auto"
      data-more={hasMore ? "" : undefined}
    >
      {heading ? (
        <div
          className={`shrink-0 px-5 pt-6 md:px-6 ${children ? "pb-5" : "pb-1"}`}
        >
          {heading}
        </div>
      ) : null}
      {children ? (
        // The 4px above and below is room for a focus ring, which this box
        // would otherwise cut off.
        <div className="scrollbar-design flex min-h-0 flex-1 flex-col overflow-x-clip overflow-y-auto px-5 py-1 group-data-short/dialog:shrink-0 group-data-short/dialog:basis-auto group-data-short/dialog:overflow-visible md:px-6">
          <div className="relative flex shrink-0 grow flex-col gap-6">
            {children}
            <div
              ref={endRef}
              aria-hidden
              className="pointer-events-none absolute bottom-0 h-px w-px"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
