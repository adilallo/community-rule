"use client";

import Image from "next/image";
import NextLink from "next/link";
import MultiSelect from "../../controls/MultiSelect";
import InlineTextButton from "../../buttons/InlineTextButton";
import TextInput from "../../controls/TextInput";
import TextArea from "../../controls/TextArea";
import NavigationLink from "../../navigation/Link";
import Tag from "../../utility/Tag";
import InputLabel from "../../type/InputLabel";
import type { RuleBottomLink, RuleViewProps } from "./Rule.types";

export function RuleView({
  title,
  description,
  onDescriptionClick,
  descriptionEmptyHint,
  descriptionEditAriaLabel,
  onTitleClick,
  titleEditAriaLabel,
  icon,
  backgroundColor,
  className,
  onClick,
  href,
  onKeyDown,
  expanded,
  size,
  categories,
  logoUrl,
  logoAlt,
  communityInitials,
  hideCategoryAddButton = false,
  interactive,
  hasBottomLinks = false,
  bottomStatusLabel,
  bottomLinks,
  recommended = false,
  sizeLabel,
  templateGridFigmaShell = false,
  fluidWidth = false,
  descriptionAtBottom = false,
  surfaceColor,
  cardAriaLabel,
  recommendedLabel,
  hasNameField = false,
  nameValue = "",
  nameLabel,
  namePlaceholder,
  onNameChange,
  descriptionLabel,
  descriptionPlaceholder,
  descriptionHelperText,
  onDescriptionChange,
  onLogoClick,
  logoUploadAriaLabel,
}: RuleViewProps) {
  const ariaLabel = cardAriaLabel;
  const interactiveCard = interactive ?? false;

  // Size-based styling
  const isLarge = size === "L";
  const isMedium = size === "M";
  const isSmall = size === "S";
  const isExtraSmall = size === "XS";

  // Card dimensions - use CSS classes from className if provided, otherwise use size-based logic
  // Check if className already has padding/gap classes
  const hasResponsivePadding =
    className?.includes("p-[") ||
    className?.includes("px-[") ||
    className?.includes("py-[") ||
    className?.includes("pt-[") ||
    className?.includes("pb-[");
  const hasResponsiveGap = className?.includes("gap-[");

  // Expanded + size: uniform padding on all sides (overrides conflicting utilities from `className`).
  const cardPadding =
    expanded && isLarge
      ? "!p-[24px]"
      : expanded && isMedium
        ? "!p-[16px]"
        : hasResponsivePadding
          ? ""
          : isLarge || isSmall
            ? "p-[24px]"
            : isMedium
              ? "p-[16px]"
              : "pb-[24px] pt-[12px] px-[12px]"; // XS: asymmetric padding
  const cardGap = expanded
    ? "gap-[16px]"
    : hasResponsiveGap
      ? "" // If className has responsive gap, don't add size-based gap
      : isLarge
        ? "gap-[10px]"
        : isMedium
          ? "gap-[12px]"
          : "gap-[18px]"; // XS and S: 18px gap
  const cardWidth =
    fluidWidth && expanded
      ? ""
      : expanded
        ? isLarge
          ? "w-[568px]"
          : isMedium
            ? "w-[398px]"
            : ""
        : "";

  // Logo/Icon dimensions (inner circle) after Figma header `pl-1 pr-2 py-2` in icon cell
  // (Card / Rule — e.g. `22143:900771` / `19706:12110`); outer column width holds padding + this.
  const logoSize = 103; // `next/image` prop; actual box comes from `logoContainerClass`
  const logoContainerClass = templateGridFigmaShell
    ? `
    max-[639px]:size-[56px]
    min-[640px]:max-[1023px]:size-[64px]
    min-[1024px]:size-[88px]
  `
    : `
    max-[639px]:size-[56px]
    min-[640px]:max-[1023px]:size-[64px]
    min-[1024px]:max-[1439px]:size-[56px]
    min-[1440px]:size-[88px]
  `;

  // Title typography - use CSS responsive classes
  const showRecommendedTag = recommended && !expanded;
  const titleClass =
    expanded && isLarge && !templateGridFigmaShell
      ? "font-bricolage-grotesque font-bold text-x-large-heading"
      : templateGridFigmaShell
        ? `
    font-bricolage-grotesque font-bold
    max-[639px]:text-small-heading
    min-[640px]:max-[767px]:text-x-large-heading
    min-[768px]:max-[1023px]:text-small-heading
    min-[1024px]:text-x-large-heading
  `
        : `
    max-[639px]:text-x-small-heading
    min-[640px]:max-[1023px]:font-bricolage-grotesque min-[640px]:max-[1023px]:text-medium-heading
    min-[1024px]:max-[1439px]:font-bricolage-grotesque min-[1024px]:max-[1439px]:text-small-heading
    min-[1440px]:font-bricolage-grotesque min-[1440px]:text-x-large-heading
  `;

  const descriptionClass = templateGridFigmaShell
    ? `
    max-[639px]:text-small-label max-[639px]:leading-[18px]
    min-[640px]:max-[767px]:text-large-label
    min-[768px]:max-[1023px]:text-small-label min-[768px]:max-[1023px]:leading-[18px]
    min-[1024px]:text-large-label
  `
    : isLarge
      ? "text-large-label"
      : isExtraSmall
        ? "text-x-small-label"
        : "text-small-label";

  const headerIconCellClass = templateGridFigmaShell
    ? `
            flex shrink-0 items-center justify-center
            pl-[4px] pr-[8px] py-[8px]
            max-[639px]:w-[72px]
            min-[640px]:max-[1023px]:w-[80px]
            min-[1024px]:max-[1439px]:w-[130px]
            min-[1440px]:w-[119px]
          `
    : `
            flex shrink-0 items-center justify-center
            pl-[4px] pr-[8px] py-[8px]
            max-[639px]:w-[72px]
            min-[640px]:max-[1023px]:w-[80px]
            min-[1024px]:w-[119px]
          `;

  const titleColumnMinHClass = templateGridFigmaShell
    ? "min-h-[72px] min-[640px]:min-h-[80px] min-[1024px]:max-[1439px]:min-h-[136px] min-[1440px]:min-h-[136px]"
    : "min-h-[72px] min-[640px]:min-h-[80px] min-[1024px]:min-h-[88px] min-[1440px]:min-h-[136px]";

  // Render logo/icon
  const renderLogo = () => {
    if (logoUrl) {
      // next/image cannot load blob previews or localhost optimizer targets.
      const useNativeImage =
        logoUrl.startsWith("blob:") ||
        logoUrl.startsWith("data:") ||
        logoUrl.startsWith("http://localhost") ||
        logoUrl.startsWith("https://localhost");

      const containerClass = `${logoContainerClass} relative overflow-hidden rounded-full bg-[var(--color-surface-invert-brand-teal)]`;

      if (useNativeImage) {
        return (
          <div className={containerClass}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logoUrl}
              alt={logoAlt || title}
              width={logoSize}
              height={logoSize}
              className="h-full w-full rounded-full object-cover opacity-70 mix-blend-color-burn"
            />
          </div>
        );
      }

      return (
        <div className={containerClass}>
          <Image
            src={logoUrl}
            alt={logoAlt || title}
            width={logoSize}
            height={logoSize}
            className="h-full w-full rounded-full object-cover opacity-70 mix-blend-color-burn"
          />
        </div>
      );
    }

    if (icon) {
      return (
        <div
          className={`${logoContainerClass} flex items-center justify-center`}
        >
          {icon}
        </div>
      );
    }

    if (communityInitials) {
      const initialsSize = `
        max-[639px]:text-[16px]
        min-[640px]:max-[1023px]:text-[20px]
        min-[1024px]:text-[36px]
      `;
      return (
        <div
          className={`${logoContainerClass} rounded-full bg-[var(--color-surface-default-primary)] flex items-center justify-center`}
        >
          <span
            className={`${initialsSize} font-bricolage-grotesque font-bold text-[var(--color-content-default-primary,white)]`}
          >
            {communityInitials}
          </span>
        </div>
      );
    }

    if (hasNameField) {
      return (
        <span
          className={`${logoContainerClass} flex items-center justify-center rounded-full border border-dashed border-[var(--color-content-invert-primary)] text-[24px] leading-none text-[var(--color-content-invert-primary)]`}
          aria-hidden={onLogoClick ? true : undefined}
        >
          +
        </span>
      );
    }

    return null;
  };

  const renderLogoControl = () => {
    const inner = renderLogo();
    if (!inner) return null;
    if (!onLogoClick) return inner;
    return (
      <button
        type="button"
        className="cursor-pointer rounded-full p-0"
        aria-label={logoUploadAriaLabel}
        onClick={(event) => {
          event.stopPropagation();
          onLogoClick();
        }}
      >
        {inner}
      </button>
    );
  };

  // Border radius - use CSS classes if provided via className, otherwise use size-based logic
  const borderRadiusClass = className?.includes("rounded-")
    ? "" // If className already has border radius, don't add size-based one
    : isExtraSmall
      ? "rounded-[var(--radius-200)]"
      : isSmall
        ? "rounded-[var(--radius-300)]"
        : "rounded-[var(--radius-300)]";

  function renderBottomLink(link: RuleBottomLink) {
    const shared = {
      variant: "paragraph" as const,
      type: "primary" as const,
      theme: "light" as const,
      className: link.disabled
        ? "shrink-0 pointer-events-none opacity-50"
        : "shrink-0",
      children: link.label,
    };
    if (link.href) {
      return (
        <NavigationLink
          key={link.id}
          {...shared}
          className={`${shared.className} relative z-10${link.disabled ? "" : " pointer-events-auto"}`}
          href={link.href}
          onClick={(e) => e.stopPropagation()}
        />
      );
    }
    return (
      <NavigationLink
        key={link.id}
        {...shared}
        className={`${shared.className} relative z-10${link.disabled ? "" : " pointer-events-auto"}`}
        onClick={(e) => {
          e.stopPropagation();
          if (link.disabled) return;
          link.onClick?.();
        }}
      />
    );
  }

  const cardClassName = `${backgroundColor} ${cardPadding} ${cardGap} ${borderRadiusClass} shadow-[0px_0px_48px_0px_rgba(0,0,0,0.1)] ${interactiveCard ? "hover:shadow-[0px_0px_64px_0px_rgba(0,0,0,0.15)] transition-shadow duration-200" : ""} flex flex-col items-start justify-center relative ${cardWidth || "w-full"} ${href ? "no-underline text-inherit" : ""} ${className || ""}`;
  const surfaceStyle = surfaceColor
    ? { backgroundColor: surfaceColor }
    : undefined;
  const isLinkCard = Boolean(href) && interactiveCard && !hasBottomLinks;
  const overlayHref = hasBottomLinks && href ? href : undefined;

  const hasCategories = Boolean(categories && categories.length > 0);
  const expandedDescriptionFrameClass = [
    "relative w-full shrink-0",
    hasCategories
      ? descriptionAtBottom
        ? "border-t border-solid border-[var(--color-content-invert-primary)] pt-[16px]"
        : "border-b border-solid border-[var(--color-content-invert-primary)] pb-[16px]"
      : "",
    isLarge || isMedium ? "px-0" : "px-[12px]",
  ]
    .filter(Boolean)
    .join(" ");

  const showExpandedDescription = Boolean(
    hasNameField ||
    description ||
    (onDescriptionClick && typeof descriptionEmptyHint === "string"),
  );
  const expandedDescription = showExpandedDescription ? (
    <div className={expandedDescriptionFrameClass}>
      {hasNameField && onDescriptionChange ? (
        <div
          className="flex w-full min-w-0 flex-col gap-[6px]"
          data-testid="rule-description-field"
          onClick={(event) => event.stopPropagation()}
        >
          <InputLabel
            label={descriptionLabel ?? ""}
            helpIcon={false}
            helperText={descriptionHelperText}
            size="s"
          />
          <TextArea
            label={descriptionLabel}
            placeholder={descriptionPlaceholder}
            value={description ?? ""}
            onChange={(event) => onDescriptionChange(event.target.value)}
            size="small"
            formHeader={false}
            showHelpIcon={false}
            rows={2}
          />
        </div>
      ) : onDescriptionClick ? (
        <InlineTextButton
          type="button"
          underline={false}
          data-testid="rule-description-edit"
          ariaLabel={descriptionEditAriaLabel}
          className={`${descriptionClass} w-full min-w-0 cursor-pointer whitespace-pre-wrap text-left text-[var(--color-content-invert-primary)] hover:!opacity-100 ${
            !description && descriptionEmptyHint ? "opacity-70" : ""
          }`.trim()}
          onClick={(e) => {
            e.stopPropagation();
            onDescriptionClick();
          }}
        >
          {description ?? descriptionEmptyHint ?? ""}
        </InlineTextButton>
      ) : (
        description && (
          <p
            className={`${descriptionClass} cursor-inherit text-[var(--color-content-invert-primary)]`}
          >
            {description}
          </p>
        )
      )}
    </div>
  ) : null;

  const cardBody = (
    <>
      {/* Figma: Header = `border-b` row, `gap-px`, icon `pl-1 pr-2 py-2` + `border-l` on title. */}
      <div
        className="
        border-b border-solid border-[var(--color-content-invert-primary)] flex
        w-full shrink-0 items-center gap-px
      "
      >
        {(renderLogoControl() || hasNameField) && (
          <div className={headerIconCellClass}>
            {renderLogoControl()}
          </div>
        )}
        {(title || hasNameField) && (
          <div
            className={`
            flex min-w-0 flex-1 flex-col justify-center
            ${titleColumnMinHClass}
            border-l border-solid border-[var(--color-content-invert-primary)]
          `}
          >
            {/* Inner container for header text with padding */}
            <div
              className={`
              flex w-full
              ${
                showRecommendedTag || sizeLabel
                  ? "flex-col items-start justify-center gap-1"
                  : "items-center justify-center"
              }
              max-[639px]:pl-[8px] max-[639px]:py-[8px]
              min-[640px]:max-[1023px]:pl-[12px] min-[640px]:max-[1023px]:py-[12px]
              min-[1024px]:px-[16px] min-[1024px]:py-[24px]
            `}
            >
              {showRecommendedTag ? (
                <Tag variant="templateRecommended">
                  {recommendedLabel}
                </Tag>
              ) : null}
              {sizeLabel ? (
                <span className="shrink-0 rounded-[2px] border border-solid border-[var(--color-content-invert-primary)] px-1 py-0.5 text-xx-small-label uppercase text-[var(--color-content-invert-primary)]">
                  {sizeLabel}
                </span>
              ) : null}
              {hasNameField && onNameChange ? (
                <div
                  className="flex w-full min-w-0 flex-col gap-[6px]"
                  data-testid="rule-name-field"
                  onClick={(event) => event.stopPropagation()}
                >
                  <InputLabel
                    label={nameLabel ?? ""}
                    helpIcon={false}
                    asterisk
                    size="s"
                  />
                  <TextInput
                    label={nameLabel}
                    placeholder={namePlaceholder}
                    value={nameValue}
                    onChange={(event) => onNameChange(event.target.value)}
                    inputSize="small"
                    formHeader={false}
                    showHelpIcon={false}
                    required
                    autoFocus={nameValue.trim().length === 0}
                  />
                </div>
              ) : onTitleClick ? (
                <InlineTextButton
                  type="button"
                  underline={false}
                  data-testid="rule-title-edit"
                  ariaLabel={titleEditAriaLabel}
                  className={`${titleClass} w-full min-w-0 cursor-pointer text-left text-[var(--color-content-invert-primary)] hover:!opacity-100 whitespace-normal break-words`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onTitleClick();
                  }}
                >
                  {title}
                </InlineTextButton>
              ) : interactiveCard ? (
                <h3
                  className={`${titleClass} cursor-inherit text-[var(--color-content-invert-primary)] whitespace-normal break-words w-full`}
                >
                  {title}
                </h3>
              ) : (
                <p
                  className={`${titleClass} cursor-inherit text-[var(--color-content-invert-primary)] whitespace-normal break-words w-full`}
                >
                  {title}
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {hasBottomLinks ? (
        <div
          className={`flex w-full shrink-0 flex-col ${isLarge ? "gap-6" : "gap-4"}`}
        >
          {description ? (
            <p
              className={`w-full ${descriptionClass} text-[var(--color-content-invert-primary)]`}
            >
              {description}
            </p>
          ) : null}
          {bottomLinks && bottomLinks.length > 0 ? (
            <div
              className={[
                "flex w-full min-w-0 flex-wrap items-center",
                bottomStatusLabel ? "justify-between gap-2" : "justify-end",
              ].join(" ")}
              data-figma-node="21867:47400"
            >
              {bottomStatusLabel ? (
                <span className="shrink-0 rounded-[2px] bg-[var(--color-surface-default-tertiary)] px-1 py-0.5 text-xx-small-label uppercase text-[var(--color-surface-invert-brand-teal)]">
                  {bottomStatusLabel}
                </span>
              ) : null}
              <div
                className={[
                  "flex min-w-0 flex-wrap items-center justify-end",
                  bottomStatusLabel ? "min-w-0 flex-1" : "w-auto",
                  isLarge
                    ? "gap-3 sm:gap-6 lg:gap-8"
                    : "gap-2 min-[400px]:gap-3 sm:gap-4 lg:gap-8",
                ].join(" ")}
                data-figma-node="21867:46099"
              >
                {bottomLinks.map((link) => renderBottomLink(link))}
              </div>
            </div>
          ) : null}
        </div>
      ) : expanded ? (
        <>
          {descriptionAtBottom ? null : expandedDescription}
          {/* Categories Section - Using MultiSelect */}
          {categories && categories.length > 0 && (
            <div
              className={`flex flex-col gap-[16px] items-start relative shrink-0 w-full ${
                expanded && (isLarge || isMedium) ? "px-0" : "px-[12px]"
              }`}
            >
              {categories.map((category, categoryIndex) => (
                <MultiSelect
                  key={categoryIndex}
                  label={category.name}
                  showHelpIcon={false}
                  size="s"
                  palette="inverse"
                  chipSelectAriaLabel={category.chipSelectAriaLabel}
                  options={category.chipOptions}
                  onChipClick={(chipId) => {
                    category.onChipClick?.(category.name, chipId);
                  }}
                  onAddClick={() => {
                    category.onAddClick?.(category.name);
                  }}
                  onCustomChipConfirm={(chipId, value) => {
                    category.onCustomChipConfirm?.(
                      category.name,
                      chipId,
                      value,
                    );
                  }}
                  onCustomChipClose={(chipId) => {
                    category.onCustomChipClose?.(category.name, chipId);
                  }}
                  addButton={
                    !hideCategoryAddButton && category.addButton !== false
                  }
                  addButtonText={category.addButtonText ?? ""}
                  addButtonAriaLabel={category.addButtonAriaLabel}
                  chipAriaMode={category.chipAriaMode}
                  flag={category.flag}
                  className="w-full"
                />
              ))}
            </div>
          )}
          {descriptionAtBottom ? expandedDescription : null}
        </>
      ) : (
        /* Collapsed State: Description */
        description && (
          <div
            className={
              templateGridFigmaShell
                ? "relative flex w-full shrink-0 items-center justify-start"
                : "relative flex w-full shrink-0 items-center justify-center"
            }
          >
            <p
              className={`${descriptionClass} cursor-inherit text-[var(--color-content-invert-primary)] ${
                templateGridFigmaShell ? "w-full text-left" : "flex-1"
              }`}
            >
              {description}
            </p>
          </div>
        )
      )}
    </>
  );

  if (isLinkCard && href) {
    return (
      <NextLink
        href={href}
        className={cardClassName}
        style={surfaceStyle}
        aria-label={ariaLabel}
        onClick={onClick}
      >
        {cardBody}
      </NextLink>
    );
  }

  if (overlayHref) {
    return (
      <div
        className={`${cardClassName} cursor-pointer`}
        style={surfaceStyle}
        role="article"
      >
        <NextLink
          href={overlayHref}
          className="absolute inset-0 z-0 rounded-[inherit]"
          aria-label={ariaLabel}
        />
        <div
          className={`relative z-[1] flex w-full flex-col items-start pointer-events-none ${cardGap}`}
        >
          {cardBody}
        </div>
      </div>
    );
  }

  return (
    <div
      className={cardClassName}
      style={surfaceStyle}
      tabIndex={interactiveCard ? 0 : undefined}
      role={interactiveCard ? "button" : "article"}
      aria-label={interactiveCard ? ariaLabel : undefined}
      aria-expanded={interactiveCard ? expanded : undefined}
      onClick={interactiveCard ? onClick : undefined}
      onKeyDown={interactiveCard ? onKeyDown : undefined}
    >
      {cardBody}
    </div>
  );
}
