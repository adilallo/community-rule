"use client";

import HeaderLockup from "../../type/HeaderLockup";
import type { CreateModalBodyViewProps } from "./CreateModalBody.types";

/** No paragraph in a dialog sets its own width, except an agreement's reason line, which fills it. */
const TEXT_WIDTHS =
  "[&_p.text-x-small-paragraph]:measure-x-small [&_p.text-small-paragraph]:measure-small [&_p.text-medium-paragraph]:measure-medium";

export function CreateModalBodyView({
  title,
  description,
  titleId,
  header,
  children,
  section,
  fadesIn,
  hasMore,
  scrolls,
  titleScrolls,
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
        className="pt-0 pb-0 [&_h1]:text-balance [&_h1]:[overflow-wrap:anywhere]"
      />
    ) : null);

  const fade = fadesIn ? "motion-fade" : "";

  return (
    <div
      data-dialog-body
      className={`peer/body relative flex min-h-0 flex-1 flex-col last:pb-4 md:last:pb-5 group-data-short/dialog:shrink-0 group-data-short/dialog:basis-auto ${titleScrolls ? "scrollbar-design overflow-x-clip overflow-y-auto" : ""} ${TEXT_WIDTHS}`}
      data-more={hasMore ? "" : undefined}
    >
      {heading ? (
        <div
          key={`heading-${section}`}
          className={`${fade} shrink-0 px-5 pt-6 md:px-6 [&_h1]:outline-none ${children ? "pb-5" : "pb-1"}`}
        >
          {heading}
        </div>
      ) : null}
      {children ? (
        // The 4px above and below is room for a focus ring, which this box
        // would otherwise cut off. It takes focus while it scrolls, so the arrow
        // keys reach text that no field or button brings into view.
        <div
          key={`content-${section}`}
          className={`${fade} scrollbar-design flex flex-col px-5 py-1 outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--color-border-invert-primary)] md:px-6 ${
            titleScrolls
              ? "shrink-0"
              : "min-h-0 flex-1 overflow-x-clip overflow-y-auto group-data-short/dialog:shrink-0 group-data-short/dialog:basis-auto group-data-short/dialog:overflow-visible"
          }`}
          {...(scrolls
            ? { tabIndex: 0, role: "group", "aria-labelledby": titleId }
            : {})}
        >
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
