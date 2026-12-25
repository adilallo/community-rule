"use client";

import { memo } from "react";
import Icon from "../../asset/icon/Icon";
import type { AccordionViewProps } from "./Accordion.types";

const SIZE_CLASSES: Record<AccordionViewProps["size"], string> = {
  s: "accordion-s",
  m: "accordion-m",
  l: "accordion-l",
};

function AccordionView({
  title,
  subhead,
  children,
  size,
  isOpen,
  panelId,
  buttonId,
  onToggle,
  className,
}: AccordionViewProps) {
  return (
    <div
      data-figma-node="21842-2813"
      className={`${SIZE_CLASSES[size]} ${className}`.trim()}
    >
      <h3 className="m-0">
        <button
          id={buttonId}
          type="button"
          aria-expanded={isOpen}
          aria-controls={isOpen && children ? panelId : undefined}
          onClick={onToggle}
          className="flex min-h-[var(--accordion-row)] w-full cursor-pointer items-center gap-[var(--accordion-gap)] px-[var(--space-400)] py-[var(--accordion-pad)] text-left text-[var(--color-content-default-primary)] hover:bg-[var(--color-surface-default-tertiary)] focus-visible:rounded-[var(--radius-200)] focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus-default)]"
        >
          <span className="flex min-w-0 flex-1 flex-col gap-[var(--accordion-title-gap)]">
            <span className="text-[length:var(--accordion-title)] leading-[var(--accordion-title-line)] font-medium">
              {title}
            </span>
            {subhead ? (
              <span className="text-[length:var(--accordion-subhead)] leading-[var(--accordion-subhead-line)] font-medium text-[var(--color-content-default-tertiary)]">
                {subhead}
              </span>
            ) : null}
          </span>
          <span
            className={`flex size-6 shrink-0 items-center justify-center transition-transform ${isOpen ? "-rotate-90" : "rotate-90"}`}
            aria-hidden
          >
            <Icon name="chevron_right" size={24} />
          </span>
        </button>
      </h3>
      {isOpen && children ? (
        <div
          id={panelId}
          role="region"
          aria-labelledby={buttonId}
          className="px-[var(--space-400)] pt-[var(--space-400)] pb-[var(--space-1200)] text-[length:var(--accordion-answer)] leading-[var(--accordion-answer-line)] text-[var(--color-content-default-primary)]"
        >
          {children}
        </div>
      ) : null}
      <div
        className="mx-[var(--space-400)] h-px bg-[var(--color-border-default-tertiary)] forced-colors:bg-[CanvasText]"
        aria-hidden
      />
    </div>
  );
}

AccordionView.displayName = "AccordionView";

export default memo(AccordionView);
