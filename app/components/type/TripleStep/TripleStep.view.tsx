"use client";

import Image from "next/image";
import { memo } from "react";
import { getAssetPath, tripleStepShapePath } from "../../../../lib/assetUtils";
import AssetIcon from "../../asset/icon";
import CreateRuleButton from "../../buttons/CreateRuleButton";
import type { TripleStepViewProps } from "./TripleStep.types";

const TRIPLE_STEP_NUMERIC_ICONS = [
  "numeric_1_circle",
  "numeric_2_circle",
  "numeric_3_circle",
] as const;

function TripleStepView({
  heading,
  steps,
  ctaText,
  ctaHref,
  headingId,
  className = "",
}: TripleStepViewProps) {
  /** Decorative column art — `public/assets/shapes/triple-step.svg` (288×576 viewBox). */
  const shapeSrc = getAssetPath(tripleStepShapePath());

  return (
    <section
      data-figma-node="22084-859405"
      aria-labelledby={headingId}
      className={`mx-auto w-full max-w-[1440px] max-md:px-[var(--space-500)] max-md:py-[var(--space-1000)] md:max-lg:py-[var(--space-1800)] ${className}`.trim()}
    >
      <div className="grid w-full grid-cols-1 items-center md:grid-cols-2 md:max-lg:gap-x-[var(--space-1200)]">
        <div className="flex w-full min-w-0 flex-col gap-[var(--space-1000)] break-words md:pl-[var(--space-800)] lg:pr-[var(--space-300)] lg:pl-[var(--space-1800)]">
          <h2
            id={headingId}
            className="font-bricolage-grotesque text-medium-heading text-[var(--color-content-default-primary)] md:text-small-heading lg:text-large-heading"
          >
            {heading}
          </h2>
          <ol className="m-0 flex list-none flex-col gap-[var(--space-1000)] p-0">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="flex flex-col items-start gap-[var(--space-400)]"
            >
              <AssetIcon
                name={
                  TRIPLE_STEP_NUMERIC_ICONS[Math.min(index, 2)]
                }
                size={32}
                className="shrink-0"
              />
              <div className="flex min-w-0 flex-col gap-1 text-[var(--color-content-default-primary)]">
                <p className="font-bricolage-grotesque text-xx-small-display">
                  {step.title}
                </p>
                <p className="text-small-paragraph">
                  {step.body}
                </p>
              </div>
            </li>
          ))}
          </ol>
          <div className="flex justify-start">
            <CreateRuleButton
              href={ctaHref}
              buttonType="outline"
              palette="default"
              size="medium"
              className="md:button-l"
            >
              {ctaText}
            </CreateRuleButton>
          </div>
        </div>
        <div
          className="relative hidden aspect-[1/2] min-w-0 w-full md:block"
          aria-hidden
        >
          <Image
            src={shapeSrc}
            alt=""
            fill
            unoptimized
            sizes="(min-width: 640px) 50vw, 100vw"
            className="object-contain"
          />
        </div>
      </div>
    </section>
  );
}

TripleStepView.displayName = "TripleStepView";

export default memo(TripleStepView);
