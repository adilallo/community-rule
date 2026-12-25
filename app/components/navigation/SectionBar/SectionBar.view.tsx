"use client";

import { memo } from "react";
import SectionMenu from "../SectionMenu";
import type { SectionBarViewProps } from "./SectionBar.types";

const PALETTE_CLASS: Record<SectionBarViewProps["palette"], string> = {
  default:
    "bg-[var(--color-surface-default-primary)] text-[var(--color-content-default-primary)]",
  inverse:
    "bg-[var(--section-surface)] text-[var(--color-content-invert-primary)]",
};

const BAR_CLASS =
  "h-12 border-b border-solid border-[var(--color-border-default-tertiary)]";

export const SectionBarView = memo(function SectionBarView({
  sections,
  align,
  palette,
  navLabel,
  currentId,
  boxRef,
}: SectionBarViewProps) {
  const row = currentId ? (
    <div className="flex h-full min-w-0">
      <SectionMenu
        sections={sections}
        currentId={currentId}
        className="font-inter text-[length:16px]/[24px] font-medium"
      />
    </div>
  ) : null;

  return (
    <div ref={boxRef} className="sticky top-0 z-20 h-0 print:hidden">
      {row ? (
        <nav
          aria-label={navLabel}
          data-figma-node="28771:579938"
          className={`${BAR_CLASS} ${PALETTE_CLASS[palette]} ${align === "rule" ? "-mx-[var(--page-margin)] px-[var(--page-margin)] lg:mx-0 lg:px-0" : ""}`}
        >
          {align === "rule" ? (
            <div className="h-full pl-[13px]">{row}</div>
          ) : null}
          {align === "page" ? (
            <div className="page-container h-full">{row}</div>
          ) : null}
          {align === "measure" ? (
            <div className="page-container h-full">
              <div className="page-measure h-full">{row}</div>
            </div>
          ) : null}
        </nav>
      ) : null}
    </div>
  );
});

SectionBarView.displayName = "SectionBarView";
