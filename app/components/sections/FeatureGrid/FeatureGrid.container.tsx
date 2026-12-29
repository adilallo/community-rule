"use client";

/**
 * Figma: "Section / Feature-Grid" (18632:10668)
 */

import { memo, useMemo } from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import FeatureGridView from "./FeatureGrid.view";
import type { FeatureGridProps, Feature } from "./FeatureGrid.types";

const FeatureGridContainer = memo<FeatureGridProps>(
  ({ title, subtitle, className = "" }) => {
    const t = useTranslation();

    const features: Feature[] = useMemo(
      () => [
        {
          toneClassName:
            "bg-[var(--color-surface-invert-brand-lime)] text-[var(--color-content-invert-brand-lime)]",
          title: t("pages.home.featureGrid.features.valuesAlignment.title"),
          description: t(
            "pages.home.featureGrid.features.valuesAlignment.description",
          ),
          icon: "compass",
          href: t("featureGrid.features.valuesAlignment.href") || undefined,
        },
        {
          toneClassName:
            "bg-[var(--color-surface-invert-brand-teal)] text-[var(--color-content-invert-brand-teal)]",
          title: t("pages.home.featureGrid.features.membershipGuidance.title"),
          description: t(
            "pages.home.featureGrid.features.membershipGuidance.description",
          ),
          icon: "door_open",
          href: t("featureGrid.features.membershipGuidance.href") || undefined,
        },
        {
          toneClassName:
            "bg-[var(--color-surface-invert-brand-lavender)] text-[var(--color-content-invert-brand-lavender)]",
          title: t("pages.home.featureGrid.features.decisionMaking.title"),
          description: t(
            "pages.home.featureGrid.features.decisionMaking.description",
          ),
          icon: "vote",
          href: t("featureGrid.features.decisionMaking.href") || undefined,
        },
        {
          toneClassName:
            "bg-[var(--color-surface-invert-brand-red)] text-[var(--color-content-invert-brand-red)]",
          title: t("pages.home.featureGrid.features.conflictResolution.title"),
          description: t(
            "pages.home.featureGrid.features.conflictResolution.description",
          ),
          icon: "messages_square",
          href: t("featureGrid.features.conflictResolution.href") || undefined,
        },
      ],
      [t],
    );

    const labelledBy = title ? "feature-grid-headline" : undefined;

    return (
      <FeatureGridView
        title={title}
        subtitle={subtitle}
        className={className}
        features={features}
        labelledBy={labelledBy}
      />
    );
  },
);

FeatureGridContainer.displayName = "FeatureGrid";

export default FeatureGridContainer;
