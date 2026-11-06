"use client";

import { memo } from "react";
import type { NumberedListViewProps } from "./NumberedList.types";

function NumberedListView({ items, size }: NumberedListViewProps) {
  const isM = size === "M";

  return (
    <ol className="flex flex-col gap-[var(--space-600)] items-start relative w-full list-none">
      {items.map((item, index) => (
        <li
          key={index}
          className="flex gap-[12px] items-center relative shrink-0 w-full"
        >
          {/* Number Indicator */}
          <div
            className={`bg-[var(--color-surface-invert-primary,white)] flex flex-col items-center justify-center px-[11.2px] py-[4px] relative rounded-full shrink-0 ${
              isM ? "size-[32px]" : "size-[24px]"
            }`}
          >
            <div
              className={`flex flex-col justify-center leading-[0] overflow-hidden relative shrink-0 text-[var(--color-content-invert-primary,black)] text-ellipsis whitespace-nowrap ${
                isM
                  ? "text-x-small-heading"
                  : "font-bricolage-grotesque text-xx-small-heading"
              }`}
            >
              <span>{index + 1}</span>
            </div>
          </div>

          {/* Content */}
          <div className="flex flex-[1_0_0] flex-col gap-[var(--space-100)] items-start justify-center min-h-px min-w-px">
            {/* Title */}
            <div className="flex items-center relative shrink-0 w-full">
              <h3
                className={`flex-[1_0_0] min-h-px min-w-px overflow-hidden relative text-[var(--color-content-default-primary,white)] text-ellipsis whitespace-pre-wrap ${
                  isM
                    ? "text-x-small-heading"
                    : "font-bricolage-grotesque text-xx-small-heading"
                }`}
              >
                {item.title}
              </h3>
            </div>

            {item.description ? (
              <p
                className={`max-w-[640px] overflow-hidden relative shrink-0 text-[var(--color-content-default-tertiary,#b4b4b4)] text-ellipsis w-full whitespace-pre-wrap ${
                  isM
                    ? "text-small-paragraph"
                    : "text-x-small-paragraph"
                }`}
              >
                {item.description}
              </p>
            ) : null}
          </div>
        </li>
      ))}
    </ol>
  );
}

NumberedListView.displayName = "NumberedListView";

export default memo(NumberedListView);
