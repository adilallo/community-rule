"use client";

import { memo } from "react";
import Chip from "../Chip";
import Icon from "../../asset/icon";
import Button from "../../buttons/Button";
import InputLabel from "../../type/InputLabel";
import { SentenceWithList } from "../../type/SentenceWithList";
import type { MultiSelectViewProps } from "./MultiSelect.types";

/**
 * An unselected chip with a plus, and a round + from 640. `enabled:` because
 * Button's own ghost colors would win over plain ones.
 */
const COMPACT_ADD_CLASS =
  "gap-[var(--space-100)] max-md:[--button-icon:12px] enabled:text-[color:var(--color-content-default-brand-primary)] enabled:outline-[var(--color-border-default-control)] enabled:hover:outline-[var(--color-border-default-brand-primary)]";

function MultiSelectView({
  label,
  hasHelpIcon,
  size,
  labelSize,
  gapSize,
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
  errorLine,
  onCustomChipConfirm,
  onCustomChipClose,
  maxSelections,
  selectionCountText,
  limitReachedAnnouncement,
  className,
}: MultiSelectViewProps) {
  const isSmall = size === "s";
  const isInverse = palette === "inverse";

  const gapClass =
    gapSize === "s" ? "gap-[var(--space-200)]" : "gap-[var(--space-300)]";
  const pressAreaClass =
    isSmall && gapSize === "m"
      ? // `card-edge` draws the chip's line with `::before`.
        "relative after:absolute after:inset-x-0 after:-inset-y-[7px]"
      : "";

  // The open field replaces the button that opened it.
  const showAddButton =
    hasAddButton && !options.some((option) => option.state === "custom");
  const selectedCount = options.filter((o) => o.state === "selected").length;
  const atLimit =
    maxSelections != null && selectedCount >= maxSelections;
  const countCaption = selectionCountText?.trim() ?? "";
  const hint = helperTextProp?.trim();
  const headerHelper = hint || countCaption || undefined;
  const chipLabelClass = isSmall ? "text-x-small-label" : "text-medium-label";
  const legendText = groupName?.trim();
  const Root = legendText ? "fieldset" : "div";
  const isRadioGroup = selectionMode === "single";
  const error = errorMessage ? (
    <p
      className="w-full text-small-paragraph text-[color:var(--color-content-default-negative-primary)]"
      role="alert"
    >
      {errorMessage}
    </p>
  ) : null;

  return (
    <Root
      className={`flex flex-col ${gapClass} items-start relative w-full min-w-0 border-0 p-0 m-0 ${className}`}
      {...(isRadioGroup ? { role: "radiogroup" } : {})}
    >
      {legendText ? (
        <legend className="sr-only">{legendText}</legend>
      ) : null}
      {/* Label using InputLabel component */}
      {hasFormHeader && label && (
        <div className="flex w-full min-w-0 flex-col gap-x-[var(--space-200)] gap-y-[var(--space-050)] md:flex-row md:items-baseline">
          <InputLabel
            label={label}
            hasHelpIcon={hasHelpIcon}
            helperText={hint ? undefined : headerHelper}
            size={labelSize}
            palette={palette}
            tone="primary"
            className={`[&_p]:font-medium ${hint ? "md:w-auto" : ""}`}
          />
          {hint ? (
            <p
              className={`${chipLabelClass} shrink-0 text-[color:var(--color-content-default-tertiary)]`}
            >
              {hint}
            </p>
          ) : null}
        </div>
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
              className={isCustom ? "" : pressAreaClass}
              disabled={chipDisabled || option.state === "disabled"}
              hasWarning={option.hasWarning}
              role={isRadioGroup && !isCustom ? "radio" : undefined}
              isToggle={chipAriaMode === "toggle"}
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

        {(showAddButton || flag) && (
          <span className="inline-flex max-w-full min-w-0 flex-nowrap items-center gap-[var(--space-200)]">
            {showAddButton ? (
              <Button
                id={addButtonId}
                buttonType={addButtonText ? "ghost" : "outline"}
                size={isSmall ? "small" : "large"}
                palette={palette}
                ariaLabel={addButtonAriaLabel}
                disabled={atLimit}
                hasText={Boolean(addButtonText)}
                className={
                  hasCompactAddButton
                    ? `${COMPACT_ADD_CLASS} ${isSmall ? "p-[var(--space-200)] enabled:[--edge:1.25px]" : "p-[var(--space-300)] enabled:[--edge:2px]"}`
                    : addButtonText
                      ? "px-0"
                      : ""
                }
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
          </span>
        )}
      </div>
      {note ? (
        <p
          className={`w-full text-small-paragraph wrap-break-word ${
            isInverse
              ? "text-[color:var(--color-content-default-brand-accent)]"
              : "text-[color:var(--color-content-default-tertiary)]"
          }`}
        >
          <SentenceWithList text={note} />
        </p>
      ) : null}
      {errorLine === "kept" ? (
        <div className="min-h-[1lh] w-full text-small-paragraph">{error}</div>
      ) : error ? (
        // No height, and no gap above it: what is under the options would move.
        <div
          className={`relative h-0 w-full ${
            gapSize === "s"
              ? "-mt-[var(--space-200)]"
              : "-mt-[var(--space-300)]"
          }`}
        >
          <div
            className={`pb-[var(--space-400)] ${
              gapSize === "s"
                ? "pt-[var(--space-200)]"
                : "pt-[var(--space-300)]"
            }`}
          >
            {error}
          </div>
        </div>
      ) : null}
    </Root>
  );
}

MultiSelectView.displayName = "MultiSelectView";

export default memo(MultiSelectView);
