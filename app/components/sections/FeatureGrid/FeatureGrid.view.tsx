"use client";

import Link from "next/link";
import { useTranslation } from "../../../contexts/MessagesContext";
import Icon from "../../asset/icon";
import ContentLockup from "../../type/ContentLockup";
import { SentenceWithList } from "../../type/SentenceWithList";
import type { Feature, FeatureGridViewProps } from "./FeatureGrid.types";

function FeatureTileBody({ feature }: { feature: Feature }) {
  return (
    <>
      <div className="flex items-center justify-between">
        <Icon name={feature.icon} size={32} className="shrink-0" />
        <Icon name="arrow_back" className="-me-1 shrink-0 rotate-180" />
      </div>
      <div className="flex flex-col gap-[var(--space-200)]">
        <p className="part-title break-words text-[var(--color-content-invert-primary)] lg:-me-3">
          {feature.title}
        </p>
        <p className="body-text break-words">
          <SentenceWithList text={feature.description} />
        </p>
      </div>
    </>
  );
}

/** Figma **Section / Feature-Grid** [18632:10668](https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=18632-10668&m=dev). */
function FeatureGridView({
  title,
  subtitle,
  className = "",
  features,
  labelledBy,
}: FeatureGridViewProps) {
  const t = useTranslation();
  const ariaLabel = t("featureGrid.ariaLabel");
  const linkText = t("featureGrid.linkText");
  const linkHref = t("featureGrid.linkHref");

  return (
    <section
      className={`mx-auto w-full max-w-[1440px] md:max-lg:page-margins lg:py-[80px] ${className}`.trim()}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : ariaLabel}
    >
      <div
        data-figma-node="18632-10668"
        className="flex w-full flex-col gap-[var(--space-1000)] bg-[#111111] px-[var(--space-500)] py-[var(--space-800)] md:gap-[var(--space-1200)] md:rounded-[var(--radius-500)] md:p-[var(--space-1200)] lg:flex-row lg:items-center lg:gap-[var(--space-600)] lg:p-[var(--space-1800)]"
      >
          <div className="lg:min-w-0 lg:flex-1">
            <ContentLockup
                title={title}
                subtitle={subtitle}
                size="M"
                className="md:content-lockup-l"
                linkText={linkText}
                linkHref={linkHref}
                linkInline
                titleId={labelledBy}
                headingLevel="h2"
              />
          </div>

          <div className="grid w-full auto-rows-fr grid-cols-1 gap-[var(--space-400)] md:grid-cols-2 lg:min-w-0 lg:flex-1 lg:gap-[var(--space-600)]">
            {features.map((feature) => {
              const tileClassName = `flex flex-col gap-[var(--space-500)] p-[var(--space-600)] ${feature.toneClassName} rounded-[var(--radius-200)] md:rounded-[var(--radius-400)] lg:rounded-[var(--radius-500)]`;
              if (feature.href) {
                return (
                  <Link
                    key={feature.title}
                    href={feature.href}
                    className={`${tileClassName} no-underline touch-manipulation [-webkit-tap-highlight-color:transparent] card-edge focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus-invert)]`}
                  >
                    <FeatureTileBody feature={feature} />
                  </Link>
                );
              }
              return (
                <div key={feature.title} className={tileClassName}>
                  <FeatureTileBody feature={feature} />
                </div>
              );
            })}
          </div>
      </div>
    </section>
  );
}

export default FeatureGridView;
