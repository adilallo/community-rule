"use client";

import { memo } from "react";
import type { CreditsViewProps } from "./Credits.types";

function CreditsView({ heading, rows }: CreditsViewProps) {
  return (
    <section
      data-figma-node="24240:1547"
      className="page-container section-space bg-black"
      aria-labelledby="about-credits-heading"
    >
      <div className="page-measure flex pt-[41px] flex-col items-center gap-12">
        <h2
          id="about-credits-heading"
          className="text-center section-title text-[var(--color-content-default-primary)]"
        >
          {heading}
        </h2>
        <dl className="m-0 flex w-full flex-col gap-5">
          {rows.map((row) => (
            <div
              key={row.role}
              className="flex flex-col gap-1 border-b border-[var(--color-border-default-tertiary)] pb-4"
            >
              <dt className="text-small-paragraph text-[var(--color-content-default-tertiary)]">
                {row.role}
              </dt>
              <dd className="measure-medium m-0 text-medium-label text-[var(--color-content-default-primary)]">
                {row.name}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

CreditsView.displayName = "CreditsView";

export default memo(CreditsView);
