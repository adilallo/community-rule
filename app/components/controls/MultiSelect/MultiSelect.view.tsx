"use client";

import { memo } from "react";
import Chip from "../Chip";
import Icon from "../../asset/icon";
import Button from "../../buttons/Button";
import InputLabel from "../../type/InputLabel";
import { SentenceWithList } from "../../type/SentenceWithList";
import type { MultiSelectViewProps } from "./MultiSelect.types";

/** A filled button that becomes the round outline one from 640. */
const COMPACT_ADD_CLASS =
  "max-md:bg-[var(--color-surface-default-secondary)] max-md:text-[var(--color-content-default-tertiary)] md:px-[var(--space-200)] md:outline-[var(--color-border-invert-primary)] md:hover:outline-[var(--color-border-default-brand-primary)]";

function MultiSelectView({
  label,
  hasHelpIcon,
  size,
  labelSize,
  palette,
  options,
  onChipClick,
  onAddClick,
  hasAddButton,
  addButtonText,
  hasCompactAddButton,
  flag,
  note,
  addButtonAriaLabel,
  addButtonId,
  chipAriaMode,
  chipSelectAriaLabel,
  chipDeselectAriaLabel,
  chipMissingWordsAriaLabel,
  chipMissingSignalsAriaLabel,
  hasFormHeader,
  helperText: helperTextProp,
  groupName,
  selectionMode,
  errorMessage,
  onCustomChipConfirm,
  onCustomChipClose,
  maxSelections,
  selectionCountText,
  limitReachedAnnouncement,
  className,
}: MultiSelectViewProps) {
  const isSmall = size === "s";
  const isInverse = palette === "inverse";

  const gapClass = isSmall
    ? "gap-[var(--space-200)]"
    : "gap-[var(--space-300)]";

  // The open field replaces the button that opened it.
  const showAddButton =
    hasAddButton && !options.some((option) => option.state === "custom");
  const selectedCount = options.filter((o) => o.state === "selected").length;
  const atLimit =
    maxSelections != null && selectedCount >= maxSelections;
  const countCaption = selectionCountText?.trim() ?? "";
  const headerHelper = helperTextProp?.trim() || countCaption || undefined;
  const legendText = groupName?.trim();
  const Root = legendText ? "fieldset" : "div";
  const isRadioGroup = selectionMode === "single";

  return (
    <Root
      className={`flex flex-col ${isSmall ? "gap-[var(--space-200)]" : "gap-[var(--space-300)]"} items-start relative w-full min-w-0 border-0 p-0 m-0 ${className}`}
      {...(isRadioGroup ? { role: "radiogroup" } : {})}
    >
      {legendText ? (
        <legend className="sr-only">{legendText}</legend>
      ) : null}
      {/* Label using InputLabel component */}
      {hasFormHeader && label && (
        <InputLabel
          label={label}
          hasHelpIcon={hasHelpIcon}
          helperText={headerHelper}
          size={labelSize}
          palette={palette}
          tone="primary"
        />
      )}

      {!hasFormHeader || !label ? (
        headerHelper ? (
          <p className="w-full text-right text-x-small-paragraph text-[color:var(--color-content-default-tertiary)]">
            {headerHelper}
          </p>
        ) : null
      ) : null}

      {limitReachedAnnouncement ? (
        <p className="sr-only" aria-live="polite">
          {atLimit ? limitReachedAnnouncement : ""}
        </p>
      ) : null}

      {/* Chips container */}
      <div
        className={`flex flex-wrap ${gapClass} items-center relative shrink-0 w-full`}
      >
        {options.map((option) => {
          const isCustom = option.state === "custom";
          const isSelected = option.state === "selected";
          const chipDisabled = !isCustom && !isSelected && atLimit;
          return (
            <Chip
              key={option.id}
              label={isCustom ? "" : option.label}
              type={isCustom ? "custom" : "default"}
              selected={isSelected}
              palette={palette}
              size={size}
              disabled={chipDisabled || option.state === "disabled"}
              hasWarning={option.hasWarning}
              role={isRadioGroup && !isCustom ? "radio" : undefined}
              ariaLabel={
                isCustom || !option.label
                  ? undefined
                  : option.ariaLabel
                    ? option.ariaLabel
                    : option.hasWarning
                      ? (option.warningKind === "signals"
                          ? chipMissingSignalsAriaLabel
                          : chipMissingWordsAriaLabel
                        ).replace("{label}", option.label)
                      : chipAriaMode === "label"
                        ? option.label
                        : (isSelected
                            ? chipDeselectAriaLabel
                            : chipSelectAriaLabel
                          ).replace("{label}", option.label)
              }
              onClick={() => {
                if (!isCustom && !chipDisabled && onChipClick) {
                  onChipClick(option.id);
                }
              }}
              onCheck={(value, e) => {
                e.stopPropagation();
                if (onCustomChipConfirm) {
                  onCustomChipConfirm(option.id, value);
                }
              }}
              onClose={(e) => {
                e.stopPropagation();
                if (onCustomChipClose) {
                  onCustomChipClose(option.id);
                }
              }}
            />
          );
        })}

        {(showAddButton || flag || note) && (
          <span
            className={`inline-flex max-w-full min-w-0 flex-nowrap items-center gap-[var(--space-200)] ${
              note ? "max-md:flex-wrap" : ""
            }`}
          >
            {showAddButton ? (
              <Button
                id={addButtonId}
                buttonType={addButtonText ? "ghost" : "outline"}
                size={isSmall ? "small" : "large"}
                palette={palette}
                ariaLabel={addButtonAriaLabel}
                disabled={atLimit}
                hasText={Boolean(addButtonText)}
                className={hasCompactAddButton ? COMPACT_ADD_CLASS : ""}
                leadingIcon={
                  <Icon
                    name="add"
                    className={
                      isInverse || atLimit
                        ? ""
                        : "text-[color:var(--color-content-default-brand-primary)]"
                    }
                  />
                }
                onClick={(event) => {
                  event.stopPropagation();
                  onAddClick?.();
                }}
              >
                <span className={hasCompactAddButton ? "md:sr-only" : ""}>
                  {addButtonText}
                </span>
              </Button>
            ) : null}
            {flag ? (
              <span
                className={`inline-flex min-w-0 items-center gap-[var(--space-100)] text-x-small-paragraph ${
                  isInverse
                    ? "text-[color:var(--color-content-invert-primary)]"
                    : "text-[color:var(--color-content-default-primary)]"
                }`}
              >
                <Icon
                  name="warning"
                  size={12}
                  className="shrink-0 text-current"
                />
                {flag}
              </span>
            ) : null}
            {note ? (
              <span
                className={`min-w-0 text-x-small-paragraph wrap-break-word ${
                  isInverse
                    ? "text-[color:var(--color-content-invert-primary)]"
                    : "text-[color:var(--color-content-default-primary)]"
                }`}
              >
                <SentenceWithList text={note} />
              </span>
            ) : null}
          </span>
        )}
      </div>
      {errorMessage ? (
        <p
          className="w-full text-x-small-paragraph text-[color:var(--color-content-default-negative-primary)]"
          role="alert"
        >
          {errorMessage}
        </p>
      ) : null}
    </Root>
  );
}

MultiSelectView.displayName = "MultiSelectView";

export default memo(MultiSelectView);
