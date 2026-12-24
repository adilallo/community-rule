"use client";

import { memo } from "react";
import type { RebuildProcessViewProps } from "./RebuildProcess.types";

function RebuildProcessView({ heading, body }: RebuildProcessViewProps) {
  return (
    <section
      data-figma-node="24237:1085"
      className="border-b border-white/15 bg-black"
      aria-labelledby="about-rebuild-heading"
    >
      <div className="page-container section-space flex flex-col gap-6 lg:grid lg:grid-cols-12">
        <h2
          id="about-rebuild-heading"
          className="font-bricolage-grotesque text-heading-l text-[var(--color-content-default-primary)] lg:col-span-4"
        >
          {heading}
        </h2>
        <p className="font-inter text-paragraph-l text-[var(--color-content-default-tertiary)] lg:col-span-8 lg:text-paragraph-xl">
          {body}
        </p>
      </div>
    </section>
  );
}

RebuildProcessView.displayName = "RebuildProcessView";

export default memo(RebuildProcessView);
