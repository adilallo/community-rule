"use client";

import { memo } from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import { RuleView } from "./Rule.view";
import type { RuleProps } from "./Rule.types";

declare global {
  interface Window {
    gtag?: (
      _command: string,
      _eventName: string,
      _params?: Record<string, unknown>,
    ) => void;
    analytics?: {
      track: (_eventName: string, _params?: Record<string, unknown>) => void;
    };
  }
}

/**
 * Figma: "Card / Rule" (19706:12111).
 */
const RuleContainer = memo<RuleProps>(
  ({
    title,
    description,
    onDescriptionClick,
    descriptionEmptyHint,
    descriptionEditAriaLabel,
    onTitleClick,
    titleEditAriaLabel,
    titleHref,
    icon,
    backgroundColor = "bg-[var(--color-teal-teal100)]",
    className = "",
    onClick,
    href,
    prefetchOnReach = false,
    ariaLabel: ariaLabelProp,
    expanded = false,
    size: sizeProp,
    categories,
    logoUrl,
    logoAlt,
    communityName,
    hideCategoryAddButton = false,
    interactive,
    hasBottomLinks = false,
    bottomStatusLabel,
    bottomLinks,
    hasRecommendedTag = false,
    sizeLabel,
    titleAs,
    surfaceColor,
    hasNameField = false,
    nameValue,
    nameLabel,
    namePlaceholder,
    onNameChange,
    descriptionLabel,
    descriptionPlaceholder,
    descriptionHelperText,
    onDescriptionChange,
    onLogoClick,
    logoUploadAriaLabel,
  }) => {
    const size = sizeProp ?? "L";
    const isInteractive =
      interactive ?? Boolean((href || onClick) && !hasBottomLinks);
    const t = useTranslation("ruleCard");
    const trimmedAriaLabel = ariaLabelProp?.trim() ?? "";
    const cardAriaLabel =
      trimmedAriaLabel.length > 0 ? trimmedAriaLabel : title;
    const recommendedLabel = t("recommendedLabel");

    const handleClick = () => {
      if (!isInteractive || hasBottomLinks) return;
      // Basic analytics event tracking
      if (typeof window !== "undefined" && window.gtag) {
        window.gtag("event", "template_selected", {
          template_name: title,
          template_type: "governance_pattern",
        });
      }

      // Custom analytics event for other tracking systems
      if (typeof window !== "undefined" && window.analytics) {
        window.analytics.track("Template Selected", {
          templateName: title,
          templateType: "governance_pattern",
        });
      }

      if (onClick) onClick();
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (!isInteractive || hasBottomLinks) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handleClick();
      }
    };

    return (
      <RuleView
        title={title}
        description={description}
        onDescriptionClick={onDescriptionClick}
        descriptionEmptyHint={descriptionEmptyHint}
        descriptionEditAriaLabel={descriptionEditAriaLabel}
        onTitleClick={onTitleClick}
        titleEditAriaLabel={titleEditAriaLabel}
        titleHref={titleHref}
        icon={icon}
        backgroundColor={backgroundColor}
        className={className}
        href={href}
        prefetchOnReach={prefetchOnReach}
        onClick={isInteractive && !hasBottomLinks ? handleClick : undefined}
        onKeyDown={
          isInteractive && !hasBottomLinks && !href ? handleKeyDown : undefined
        }
        expanded={expanded}
        size={size}
        categories={categories}
        logoUrl={logoUrl}
        logoAlt={logoAlt}
        communityName={communityName}
        hideCategoryAddButton={hideCategoryAddButton}
        interactive={isInteractive}
        hasBottomLinks={hasBottomLinks}
        bottomStatusLabel={bottomStatusLabel}
        bottomLinks={bottomLinks}
        hasRecommendedTag={hasRecommendedTag}
        sizeLabel={sizeLabel}
        titleAs={titleAs}
        surfaceColor={surfaceColor}
        cardAriaLabel={cardAriaLabel}
        recommendedLabel={recommendedLabel}
        hasNameField={hasNameField}
        nameValue={nameValue}
        nameLabel={nameLabel}
        namePlaceholder={namePlaceholder}
        onNameChange={onNameChange}
        descriptionLabel={descriptionLabel}
        descriptionPlaceholder={descriptionPlaceholder}
        descriptionHelperText={descriptionHelperText}
        onDescriptionChange={onDescriptionChange}
        onLogoClick={onLogoClick}
        logoUploadAriaLabel={logoUploadAriaLabel}
      />
    );
  },
);

RuleContainer.displayName = "Rule";

export default RuleContainer;
