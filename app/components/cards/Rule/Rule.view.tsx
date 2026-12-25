"use client";

import Image from "next/image";
import NextLink from "next/link";
import type { CSSProperties } from "react";
import Icon from "../../asset/icon";
import InlineTextButton from "../../buttons/InlineTextButton";
import MultiSelect from "../../controls/MultiSelect";
import TextArea from "../../controls/TextArea";
import TextInput from "../../controls/TextInput";
import NavigationLink from "../../navigation/Link";
import InputLabel from "../../type/InputLabel";
import Tag from "../../utility/Tag";
import type { RuleBottomLink, RuleViewProps } from "./Rule.types";

/**
 * `next/image` cannot load blob previews or localhost optimizer targets. It also
 * asks for uploads without the reader's session, so a private logo comes back 404.
 */
const NATIVE_IMAGE_URL = /^(blob:|data:|https?:\/\/localhost|\/api\/uploads\/)/;

const MARK_CIRCLE = "size-[var(--rule-mark)] shrink-0 rounded-full";
const INK = "text-[color:var(--color-content-invert-primary)]";
const TITLE = `w-full min-w-0 break-words font-bricolage-grotesque text-[length:var(--rule-title)] font-bold leading-[var(--rule-title-line)] ${INK}`;
const TEXT = `w-full min-w-0 break-words text-[length:var(--rule-text)] font-medium leading-[var(--rule-text-line)] ${INK}`;
const HOVER_EDGE =
  "outline-2 -outline-offset-2 outline-transparent outline-solid hover:outline-[var(--color-border-invert-brand-primary)]";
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
  onKeyDown,
  expanded,
  size,
  categories,
  logoUrl,
  logoAlt,
  communityInitials,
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
    "relative flex w-full flex-col items-start shadow-[0px_0px_48px_0px_rgba(0,0,0,0.1)]",
    interactive
      ? `cursor-pointer ${HOVER_EDGE} focus-visible:shadow-[var(--shadow-focus-default)]`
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
    if (logoUrl) {
      const logo = {
        src: logoUrl,
        alt: logoAlt || title,
        width: 106,
        height: 106,
        className: `${MARK_CIRCLE} bg-[var(--color-gray-000)] object-cover`,
      };
      return NATIVE_IMAGE_URL.test(logoUrl) ? (
        // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
        <img {...logo} />
      ) : (
        // eslint-disable-next-line jsx-a11y/alt-text
        <Image {...logo} />
      );
    }
    if (icon) {
      return (
        <div className="flex size-[var(--rule-mark)] shrink-0 items-center justify-center">
          {icon}
        </div>
      );
    }
    if (communityInitials) {
      return (
        <div
          className={`${MARK_CIRCLE} flex items-center justify-center bg-[var(--color-surface-default-primary)] text-[length:24px] font-medium leading-[28px] text-[color:var(--color-content-default-primary)]`}
        >
          {communityInitials}
        </div>
      );
    }
    if (hasNameField) {
      return (
        <span
          className={`${MARK_CIRCLE} flex items-center justify-center border border-dashed border-[var(--color-content-invert-primary)] ${INK}`}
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
      className={`flex min-h-[var(--rule-header)] w-full shrink-0 items-stretch ${
        hasBody
          ? "border-b border-solid border-[var(--color-content-invert-primary)]"
          : ""
      } ${hasNameField ? "max-[374px]:flex-wrap" : ""}`}
    >
      {mark ? (
        <div className="flex shrink-0 items-center justify-center p-[var(--rule-mark-pad)]">
          {onLogoClick ? (
            <button
              type="button"
              className={`cursor-pointer rounded-full p-0 ${FOCUS_RING}`}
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
        </div>
      ) : null}
      <div
        className={`flex min-w-0 flex-1 flex-col items-start justify-center gap-[var(--rule-tag-gap)] border-l border-solid border-[var(--color-content-invert-primary)] p-[var(--rule-title-pad)] ${
          hasNameField
            ? "max-[374px]:basis-full max-[374px]:border-l-0 max-[374px]:px-0"
            : ""
        }`}
      >
        {hasRecommendedTag && !expanded ? (
          <Tag variant="selected">{recommendedLabel}</Tag>
        ) : null}
        {sizeLabel ? <Tag variant="outline">{sizeLabel}</Tag> : null}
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
            className="flex min-w-0 flex-wrap items-center justify-end gap-x-[var(--rule-links-gap)] gap-y-[var(--space-250)]"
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
        <div className="flex w-full shrink-0 flex-col items-start gap-[var(--rule-section-gap)] px-[var(--rule-inset)]">
          {categories?.map((category, categoryIndex) => (
            <MultiSelect
              key={categoryIndex}
              label={category.name}
              hasHelpIcon={false}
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
              className="w-full"
            />
          ))}
        </div>
      ) : null}
      {showExpandedDescription ? (
        <div
          className={`w-full shrink-0 px-[var(--rule-description-inset,0px)] ${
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
    return (
      <NextLink
        {...cardProps}
        href={href}
        aria-label={cardAriaLabel}
        onClick={onClick}
      >
        {cardBody}
      </NextLink>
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
