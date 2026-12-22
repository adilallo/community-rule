"use client";

/**
 * Figma: "Section / Feature-Grid" (18632:10668)
 */

import { memo, useMemo } from "react";
import { featureIconPath, getAssetPath } from "../../../../lib/assetUtils";
import { useTranslation } from "../../../contexts/MessagesContext";
import FeatureGridView from "./FeatureGrid.view";
import type { FeatureGridProps, Feature } from "./FeatureGrid.types";

const FeatureGridContainer = memo<FeatureGridProps>(
  ({ title, subtitle, className = "" }) => {
    const t = useTranslation();

    const features: Feature[] = useMemo(
      () => [
        {
          backgroundColor: "bg-[var(--color-surface-invert-brand-lime)]",
          title: t("pages.home.featureGrid.features.valuesAlignment.title"),
          description: t(
            "pages.home.featureGrid.features.valuesAlignment.description",
          ),
          descriptionClassName: "text-[var(--color-content-invert-brand-lime)]",
          iconSrc: getAssetPath(featureIconPath("arrow-left-right")),
          href: t("featureGrid.features.valuesAlignment.href") || undefined,
        },
        {
          backgroundColor: "bg-[var(--color-surface-invert-brand-teal)]",
          title: t("pages.home.featureGrid.features.membershipGuidance.title"),
          description: t(
            "pages.home.featureGrid.features.membershipGuidance.description",
          ),
          descriptionClassName: "text-[var(--color-content-invert-brand-teal)]",
          iconSrc: getAssetPath(featureIconPath("door-open")),
          href: t("featureGrid.features.membershipGuidance.href") || undefined,
        },
        {
          backgroundColor: "bg-[var(--color-surface-invert-brand-lavender)]",
          title: t("pages.home.featureGrid.features.decisionMaking.title"),
          description: t(
            "pages.home.featureGrid.features.decisionMaking.description",
          ),
          descriptionClassName: "text-[var(--color-content-invert-brand-lavender)]",
          iconSrc: getAssetPath(featureIconPath("git-branch")),
          href: t("featureGrid.features.decisionMaking.href") || undefined,
        },
        {
          backgroundColor: "bg-[var(--color-surface-invert-brand-red)]",
          title: t("pages.home.featureGrid.features.conflictResolution.title"),
          description: t(
            "pages.home.featureGrid.features.conflictResolution.description",
          ),
          descriptionClassName: "text-[var(--color-content-invert-brand-red)]",
          iconSrc: getAssetPath(featureIconPath("message-square-share")),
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
