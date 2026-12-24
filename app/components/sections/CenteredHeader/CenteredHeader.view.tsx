"use client";

import { memo } from "react";
import { getAssetPath } from "../../../../lib/assetUtils";
import type {
  CenteredHeaderIcon,
  CenteredHeaderSegment,
  CenteredHeaderViewProps,
} from "./CenteredHeader.types";

const ICON_SRC: Record<CenteredHeaderIcon, string> = {
  arrow: "assets/shapes/about-header-arrow.svg",
  ring: "assets/shapes/about-header-ring.svg",
};

const ICON_CLASS: Record<CenteredHeaderIcon, string> = {
  arrow: "size-10 md:size-[54px] lg:size-20",
  ring: "size-8 md:size-[54px] lg:size-20",
};

function SegmentView({ segment }: { segment: CenteredHeaderSegment }) {
  if (segment.type === "word") {
    return (
      <span className="font-bricolage-grotesque text-display-m whitespace-nowrap text-[var(--color-content-default-primary)] md:text-display-xl lg:text-display-xxl">
        {segment.text}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center ${ICON_CLASS[segment.icon]}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative Figma mark */}
      <img
        src={getAssetPath(ICON_SRC[segment.icon])}
        alt=""
        width={80}
        height={80}
        className="size-full"
      />
    </span>
  );
}

function CenteredHeaderView({
  accessibleName,
  segments,
  subhead,
  credit,
}: CenteredHeaderViewProps) {
  return (
    <section
      data-figma-node="24214:25892"
      className="page-container flex flex-col items-center gap-[var(--space-600)] overflow-hidden bg-black py-[var(--space-3000)]"
      aria-labelledby="about-centered-header"
    >
      <h1 id="about-centered-header" className="sr-only">
        {accessibleName}
      </h1>
      <div
        aria-hidden
        className="flex w-full flex-wrap items-center justify-center gap-x-3 gap-y-2 lg:max-w-[760px] lg:gap-4"
      >
        {segments.map((segment, index) => (
          <SegmentView key={index} segment={segment} />
        ))}
      </div>
      <p className="page-measure text-center font-inter text-paragraph-m text-[var(--color-content-default-secondary)] md:text-paragraph-xl lg:font-bricolage-grotesque lg:text-display-s">
        {subhead}
      </p>
      <div
        className="h-px w-[295px] bg-[var(--color-border-default-secondary)]"
        aria-hidden
      />
      <p className="page-measure text-center font-inter text-label-xs text-[var(--color-content-default-tertiary)] md:text-label-s">
        {credit}
      </p>
    </section>
  );
}

CenteredHeaderView.displayName = "CenteredHeaderView";

export default memo(CenteredHeaderView);
