"use client";

import NextLink from "next/link";
import type { CSSProperties } from "react";
import CommunityLogo from "../../asset/CommunityLogo";
import Icon from "../../asset/icon";
import InlineTextButton from "../../buttons/InlineTextButton";
import MultiSelect from "../../controls/MultiSelect";
import TextArea from "../../controls/TextArea";
import TextInput from "../../controls/TextInput";
import NavigationLink from "../../navigation/Link";
import PrefetchOnReachLink from "../../navigation/PrefetchOnReachLink";
import InputLabel from "../../type/InputLabel";
import Tag from "../../utility/Tag";
import type { RuleBottomLink, RuleViewProps } from "./Rule.types";

const INK = "text-[color:var(--color-content-invert-primary)]";
const TITLE = `w-full min-w-0 break-words font-bricolage-grotesque text-[length:var(--rule-title)] font-bold leading-[var(--rule-title-line)] ${INK}`;
const TEXT = `w-full max-w-[640px] min-w-0 break-words text-[length:var(--rule-text)] font-[number:var(--rule-text-weight)] leading-[var(--rule-text-line)] ${INK}`;
const SECTION_NAME = `w-full min-w-0 break-words [font-family:var(--rule-section-font)] text-[length:var(--rule-section)] font-[number:var(--rule-section-weight)] leading-[var(--rule-section-line)] ${INK}`;
const FOCUS_RING =
  "focus-visible:shadow-[var(--shadow-focus-default)] focus-visible:outline-none";
/** As wide as the words, so a press beside a short name does nothing. */
const TITLE_CONTROL =
  "block w-fit max-w-full break-words text-left decoration-2 underline-offset-4 hover:underline active:opacity-70";
/** Links are 14 or 18 tall. The padding makes the press area at least 24; the margin and the outline take it back, so nothing moves. */
const BOTTOM_LINK =
  "-m-[5px] shrink-0 p-[5px] focus-visible:outline-offset-[-1px]!";

export function RuleView({
  title,
  description,
  onDescriptionClick,
  descriptionEmptyHint,
  descriptionEditAriaLabel,
  onTitleClick,
  titleEditAriaLabel,
  titleHref,
  icon,
  backgroundColor,
  className,
  onClick,
  href,
  prefetchOnReach = false,
  onKeyDown,
  expanded,
  size,
  categories,
  logoUrl,
  logoAlt,
  communityName,
  hideCategoryAddButton = false,
  interactive = false,
  hasBottomLinks = false,
  bottomStatusLabel,
  bottomLinks,
  hasRecommendedTag = false,
  sizeLabel,
  titleAs,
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
  const isLinkCard = Boolean(href) && interactive && !hasBottomLinks;

  const cardClassName = [
    backgroundColor,
    size === "L" ? "rule-l" : "rule-m",
    "relative flex w-full flex-col items-start shadow-[0px_0px_48px_0px_rgba(0,0,0,0.1)] print:shadow-none print:outline print:-outline-offset-1 print:outline-[var(--color-content-invert-primary)]",
    interactive
      ? "cursor-pointer card-edge focus-visible:shadow-[var(--shadow-focus-default)]"
      : "",
    isLinkCard ? "text-inherit no-underline" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  const cardProps = {
    className: cardClassName,
    style: surfaceColor
      ? ({
          backgroundColor: surfaceColor,
          "--rule-surface": surfaceColor,
        } as CSSProperties)
      : undefined,
    "data-expanded": expanded || undefined,
    "data-figma-node": "19706:12111",
  };

  const renderMark = () => {
    if (icon && !logoUrl) {
      return (
        <div className="flex size-[var(--rule-mark)] shrink-0 items-center justify-center">
          {icon}
        </div>
      );
    }
    if (logoUrl || communityName !== undefined) {
      return (
        <CommunityLogo
          src={logoUrl ?? null}
          name={communityName ?? title}
          alt={logoAlt || title}
          className="size-[var(--rule-mark)]"
        />
      );
    }
    if (hasNameField) {
      return (
        <span
          className={`flex size-[var(--rule-mark)] shrink-0 items-center justify-center rounded-full border border-dashed border-[var(--color-content-invert-primary)] ${INK}`}
        >
          <Icon name="add" />
        </span>
      );
    }
    return null;
  };

  const Title = titleAs ?? "h3";
  const titleControl = onTitleClick ? (
    <InlineTextButton
      type="button"
      underline={false}
      data-testid="rule-title-edit"
      ariaLabel={titleEditAriaLabel}
      className={`${TITLE} text-left`}
      onClick={(event) => {
        event.stopPropagation();
        onTitleClick();
      }}
    >
      {title}
    </InlineTextButton>
  ) : null;

  const mark = renderMark();
  const hasBody = hasBottomLinks || expanded || Boolean(description);
  const header = (
    <div
      className={`flex w-full shrink-0 items-center gap-[var(--rule-mark-space)] ${
        hasBody
          ? "border-b border-solid pb-[var(--rule-mark-space)] border-[var(--color-content-invert-primary)]"
          : ""
      } ${hasNameField ? "max-[374px]:flex-wrap" : ""}`}
    >
      {mark ? (
        <>
          {onLogoClick ? (
            <button
              type="button"
              className={`shrink-0 cursor-pointer rounded-full p-0 ${FOCUS_RING}`}
              aria-label={logoUploadAriaLabel}
              onClick={(event) => {
                event.stopPropagation();
                onLogoClick();
              }}
            >
              {mark}
            </button>
          ) : (
            mark
          )}
          <div
            className={`h-[var(--rule-mark)] shrink-0 border-l border-solid border-[var(--color-content-invert-primary)] ${
              hasNameField ? "max-[374px]:hidden" : ""
            }`}
          />
        </>
      ) : null}
      <div
        className={`flex min-w-0 flex-1 flex-col items-start justify-center gap-[var(--rule-tag-gap)] ${
          hasNameField ? "max-[374px]:basis-full" : ""
        }`}
      >
        {hasRecommendedTag && !expanded ? (
          <Tag variant="selected">{recommendedLabel}</Tag>
        ) : null}
        {hasNameField && onNameChange ? (
          <div
            className="flex w-full min-w-0 flex-col gap-[var(--space-150)]"
            data-testid="rule-name-field"
            onClick={(event) => event.stopPropagation()}
          >
            <InputLabel
              label={nameLabel ?? ""}
              hasHelpIcon={false}
              hasAsterisk
              size="s"
              palette="inverse"
            />
            <TextInput
              label={nameLabel}
              placeholder={namePlaceholder}
              value={nameValue}
              onChange={(event) => onNameChange(event.target.value)}
              inputSize="small"
              hasFormHeader={false}
              hasHelpIcon={false}
              required
              autoFocus={nameValue.trim().length === 0}
            />
          </div>
        ) : titleHref ? (
          <Title className={TITLE}>
            <NextLink
              href={titleHref}
              className={`${TITLE_CONTROL} rounded-[var(--radius-100)] ${FOCUS_RING}`}
            >
              {title}
            </NextLink>
          </Title>
        ) : onTitleClick && hasBottomLinks ? (
          <Title className={TITLE}>
            <InlineTextButton
              underline={false}
              ariaLabel={titleEditAriaLabel}
              className={TITLE_CONTROL}
              onClick={onTitleClick}
            >
              {title}
            </InlineTextButton>
          </Title>
        ) : titleControl ? (
          titleAs ? (
            <Title className="w-full min-w-0">{titleControl}</Title>
          ) : (
            titleControl
          )
        ) : interactive ? (
          <Title className={TITLE}>{title}</Title>
        ) : (
          <p className={TITLE}>{title}</p>
        )}
        {sizeLabel ? (
          <p className={`w-full min-w-0 text-small-paragraph ${INK}`}>
            {sizeLabel}
          </p>
        ) : null}
      </div>
    </div>
  );

  const renderBottomLink = (link: RuleBottomLink) => (
    <NavigationLink
      key={link.id}
      variant="paragraph"
      type="primary"
      aria-label={link.ariaLabel}
      href={link.href}
      className={`${BOTTOM_LINK} ${
        link.disabled ? "pointer-events-none opacity-50" : ""
      }`}
      onClick={(event) => {
        event.stopPropagation();
        if (link.disabled || link.href) return;
        link.onClick?.();
      }}
    >
      {link.label}
    </NavigationLink>
  );

  const bottomLinksBody = (
    <div className="flex w-full shrink-0 flex-col gap-[var(--rule-links-space)]">
      {description ? <p className={TEXT}>{description}</p> : null}
      {bottomLinks && bottomLinks.length > 0 ? (
        <div
          className={`flex w-full min-w-0 flex-wrap items-center gap-[var(--space-250)] ${
            bottomStatusLabel ? "justify-between" : "justify-end"
          }`}
          data-figma-node="21867:47400"
        >
          {bottomStatusLabel ? (
            <Tag
              variant="selected"
              className="[--tag-label:var(--rule-surface)]"
            >
              {bottomStatusLabel}
            </Tag>
          ) : null}
          <div
            // The links' own gray is too light on a colored card.
            className="flex min-w-0 flex-wrap items-center justify-end [--color-link-primary-active:var(--color-content-invert-tertiary)] [--color-link-primary-focus:var(--color-content-invert-tertiary)] [--color-link-primary-hover:var(--color-content-invert-tertiary)] gap-x-[var(--rule-links-gap)] gap-y-[var(--space-250)]"
            data-figma-node="21867:46099"
          >
            {bottomLinks.map(renderBottomLink)}
          </div>
        </div>
      ) : null}
    </div>
  );

  const hasCategories = Boolean(categories && categories.length > 0);
  const showExpandedDescription = Boolean(
    hasNameField ||
    description ||
    (onDescriptionClick && typeof descriptionEmptyHint === "string"),
  );

  const expandedBody = (
    <>
      {hasCategories ? (
        <div className="flex w-full shrink-0 flex-col items-start gap-[var(--rule-section-gap)]">
          {categories?.map((category, categoryIndex) => (
            <div
              key={categoryIndex}
              className="flex w-full min-w-0 flex-col gap-[var(--space-200)]"
            >
              <p className={SECTION_NAME}>{category.name}</p>
              <MultiSelect
                hasFormHeader={false}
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
                  category.onCustomChipConfirm?.(category.name, chipId, value);
                }}
                onCustomChipClose={(chipId) => {
                  category.onCustomChipClose?.(category.name, chipId);
                }}
                hasAddButton={
                  !hideCategoryAddButton && category.hasAddButton !== false
                }
                addButtonText={category.addButtonText ?? ""}
                addButtonAriaLabel={category.addButtonAriaLabel}
                chipAriaMode={category.chipAriaMode}
                flag={category.flag}
                note={category.note}
              />
            </div>
          ))}
        </div>
      ) : null}
      {showExpandedDescription ? (
        <div
          className={`w-full shrink-0 ${
            hasCategories
              ? "border-t border-solid border-[var(--color-content-invert-primary)] pt-[var(--rule-edge-space)]"
              : ""
          }`}
        >
          {hasNameField && onDescriptionChange ? (
            <div
              className="flex w-full min-w-0 flex-col gap-[var(--space-150)] [--field-hint:var(--color-content-invert-tertiary)]"
              data-testid="rule-description-field"
              onClick={(event) => event.stopPropagation()}
            >
              <InputLabel
                label={descriptionLabel ?? ""}
                hasHelpIcon={false}
                size="s"
                palette="inverse"
              />
              <TextArea
                label={descriptionLabel}
                placeholder={descriptionPlaceholder}
                value={description ?? ""}
                onChange={(event) => onDescriptionChange(event.target.value)}
                hasFormHeader={false}
                hasHelpIcon={false}
                textHint={descriptionHelperText}
              />
            </div>
          ) : onDescriptionClick ? (
            <InlineTextButton
              type="button"
              underline={false}
              data-testid="rule-description-edit"
              ariaLabel={descriptionEditAriaLabel}
              className={`${TEXT} whitespace-pre-wrap text-left ${
                !description && descriptionEmptyHint ? "opacity-70" : ""
              }`}
              onClick={(event) => {
                event.stopPropagation();
                onDescriptionClick();
              }}
            >
              {description ?? descriptionEmptyHint ?? ""}
            </InlineTextButton>
          ) : (
            <p className={TEXT}>{description}</p>
          )}
        </div>
      ) : null}
    </>
  );

  const cardBody = (
    <>
      {header}
      {hasBottomLinks ? (
        bottomLinksBody
      ) : expanded ? (
        expandedBody
      ) : description ? (
        <p className={TEXT}>{description}</p>
      ) : null}
    </>
  );

  if (isLinkCard && href) {
    const CardLink = prefetchOnReach ? PrefetchOnReachLink : NextLink;
    return (
      <CardLink
        {...cardProps}
        href={href}
        aria-label={cardAriaLabel}
        onClick={onClick}
      >
        {cardBody}
      </CardLink>
    );
  }

  return (
    <div
      {...cardProps}
      tabIndex={interactive ? 0 : undefined}
      role={interactive ? "button" : "article"}
      aria-label={interactive ? cardAriaLabel : undefined}
      aria-expanded={interactive ? expanded : undefined}
      onClick={interactive ? onClick : undefined}
      onKeyDown={interactive ? onKeyDown : undefined}
    >
      {cardBody}
    </div>
  );
}
