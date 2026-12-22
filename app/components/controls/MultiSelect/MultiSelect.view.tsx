"use client";

import { memo } from "react";
import Chip from "../Chip";
import Icon from "../../asset/icon/Icon";
import InputLabel from "../../type/InputLabel";
import type { MultiSelectViewProps } from "./MultiSelect.types";

function MultiSelectView({
  label,
  showHelpIcon,
  size,
  palette,
  options,
  onChipClick,
  onAddClick,
  addButton,
  addButtonText,
  flag,
  addButtonAriaLabel,
  chipAriaMode,
  chipSelectAriaLabel,
  chipDeselectAriaLabel,
  chipMissingWordsAriaLabel,
  chipMissingSignalsAriaLabel,
  formHeader = true,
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

  // Size-based spacing
  const gapClass = isSmall
    ? "gap-[var(--space-200)]"
    : "gap-[var(--space-300)]";

  const chipSize = size;
  const selectedCount = options.filter((o) => o.state === "selected").length;
  const atLimit =
    maxSelections != null && selectedCount >= maxSelections;
  const countCaption = selectionCountText?.trim() ?? "";
  const headerHelper =
    helperTextProp?.trim() ||
    (countCaption.length > 0 ? countCaption : false);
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
      {formHeader && label && (
        <InputLabel
          label={label}
          helpIcon={showHelpIcon}
          asterisk={false}
          helperText={headerHelper}
          size={size}
          palette={palette}
        />
      )}

      {!formHeader || !label ? (
        headerHelper && typeof headerHelper === "string" ? (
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
          const chipState = chipDisabled
            ? "disabled"
            : option.state || "unselected";
          return (
            <Chip
              key={option.id}
              label={isCustom ? "" : option.label}
              state={chipState}
              palette={palette}
              size={chipSize}
              disabled={chipDisabled}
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

        {(addButton || flag) && (
          <span className="inline-flex max-w-full min-w-0 flex-nowrap items-center gap-[var(--space-200)]">
            {addButton ? (
              <button
                type="button"
                aria-label={addButtonAriaLabel}
                disabled={atLimit}
                onClick={(e) => {
                  e.stopPropagation();
                  if (atLimit) return;
                  onAddClick?.();
                }}
                className={
                  !addButtonText
                    ? `${atLimit ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:opacity-80"} bg-[var(--color-surface-default-transparent)] border-[1.25px] ${isInverse ? "border-[var(--color-border-default-primary)]" : "border-[var(--color-border-default-control)]"} border-solid flex items-center justify-center ${isSmall ? "size-[30px]" : "size-[40px]"} rounded-[var(--radius-full)] shrink-0 transition-opacity`
                    : `${atLimit ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:opacity-80"} flex items-center justify-center overflow-hidden rounded-[var(--radius-full)] shrink-0 transition-opacity ${
                        isSmall
                          ? "gap-[var(--space-100)] px-[var(--space-300)] py-[var(--space-200)]"
                          : "gap-[var(--space-150)] px-[var(--space-400)] py-[var(--space-300)]"
                      }`
                }
              >
                <svg
                  width={isSmall ? "14" : "20"}
                  height={isSmall ? "14" : "20"}
                  viewBox="0 0 14 14"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  className={`shrink-0 ${
                    isInverse
                      ? "text-[var(--color-content-invert-primary)]"
                      : "text-[var(--color-content-default-brand-primary)]"
                  }`}
                >
                  <path
                    d="M7 3V11M3 7H11"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {addButtonText ? (
                  <span
                    className={`font-medium ${isSmall ? "text-[length:var(--sizing-300)] leading-[14px]" : "text-medium-label"} ${
                      isInverse
                        ? "text-[color:var(--color-content-invert-primary)]"
                        : "text-[color:var(--color-content-default-primary)]"
                    }`}
                  >
                    {addButtonText}
                  </span>
                ) : null}
              </button>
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
