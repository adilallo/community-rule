"use client";

import { memo } from "react";
import { caseStudyVisualPath, getAssetPath } from "../../../../lib/assetUtils";
import type { CaseStudyProps } from "./CaseStudy.types";

const SURFACE_CLASS: Record<CaseStudyProps["surface"], string> = {
  blue: "bg-[var(--color-surface-default-brand-mutual-aid)]",
  neutral: "bg-[var(--color-surface-invert-secondary)]",
  rose: "bg-[var(--color-surface-invert-brand-red)]",
};

/**
 * The Mutual Aid mark and the medics' badge fill their own files. Inset here,
 * because the story banner draws the same files at their full size.
 */
const SURFACE_INSET: Record<CaseStudyProps["surface"], string> = {
  blue: "inset-x-[13.1%] inset-y-0",
  neutral: "inset-0",
  rose: "inset-[6.75%]",
};

/** Figma: ~23px corner (“Card / CaseStudy” shells). */
const CASE_TILE_RADIUS_CLASS = "rounded-[23.093px]";

function CaseStudyView({
  surface,
  imageAlt = "",
  visual,
  isLoadedAtOnce = false,
  className = "",
}: CaseStudyProps) {
  return (
    <div
      data-figma-node="21993-32352"
      className={`relative aspect-square w-[305px] max-w-full overflow-hidden ${CASE_TILE_RADIUS_CLASS} ${SURFACE_CLASS[surface]} ${className}`.trim()}
    >
      {visual ? (
        <div className="flex size-full items-center justify-center p-2">
          {visual}
        </div>
      ) : (
        <div className={`absolute ${SURFACE_INSET[surface]}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={getAssetPath(caseStudyVisualPath(surface))}
            alt={imageAlt}
            loading={isLoadedAtOnce ? "eager" : "lazy"}
            fetchPriority={isLoadedAtOnce ? "high" : undefined}
            decoding="async"
            className="pointer-events-none block size-full select-none"
          />
        </div>
      )}
    </div>
  );
}

CaseStudyView.displayName = "CaseStudyView";

export default memo(CaseStudyView);
