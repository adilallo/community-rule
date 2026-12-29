"use client";

import { memo, useEffect, useId, useRef } from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import MultiSelectView from "./MultiSelect.view";
import type { MultiSelectProps } from "./MultiSelect.types";

/**
 * Figma: "Control / Multi-Select" (19688:38384). Labelled set of chips for
 * picking multiple values, with an optional add button for custom entries.
 */
const MultiSelectContainer = memo<MultiSelectProps>(
  ({
    label,
    hasHelpIcon = false,
    size: sizeProp = "m",
    labelSize = sizeProp,
    gapSize = sizeProp,
    palette: paletteProp = "default",
    options,
    onChipClick,
    onAddClick,
    hasAddButton = true,
    addButtonText,
    hasCompactAddButton = false,
    addButtonAriaLabel: addButtonAriaLabelProp,
    chipAriaMode = "toggle",
    flag,
    note,
    hasFormHeader = true,
    helperText,
    groupName,
    selectionMode = "multiple",
    errorMessage,
    errorLine = "below",
    onCustomChipConfirm,
    onCustomChipClose,
    maxSelections,
    selectionCountText,
    limitReachedAnnouncement,
    chipSelectAriaLabel: chipSelectAriaLabelProp,
    className = "",
  }) => {
    const t = useTranslation("controlsChrome");
    const size = sizeProp;
    const palette = paletteProp;
    const addButtonId = useId();
    const isAdding = options.some((option) => option.state === "custom");
    const wasAdding = useRef(isAdding);

    // The field takes focus with it when it closes.
    useEffect(() => {
      if (wasAdding.current && !isAdding) {
        document.getElementById(addButtonId)?.focus();
      }
      wasAdding.current = isAdding;
    }, [isAdding, addButtonId]);

    return (
      <MultiSelectView
        label={label}
        hasHelpIcon={hasHelpIcon}
        size={size}
        labelSize={labelSize}
        gapSize={gapSize}
        palette={palette}
        options={options}
        onChipClick={onChipClick}
        onAddClick={onAddClick}
        hasAddButton={hasAddButton}
        addButtonText={addButtonText}
        hasCompactAddButton={hasCompactAddButton}
        flag={flag}
        note={note}
        addButtonId={addButtonId}
        addButtonAriaLabel={
          addButtonAriaLabelProp ||
          addButtonText ||
          t("multiSelectAddFallback")
        }
        chipAriaMode={chipAriaMode}
        chipSelectAriaLabel={chipSelectAriaLabelProp ?? t("chipSelect")}
        chipDeselectAriaLabel={t("chipDeselect")}
        chipMissingWordsAriaLabel={t("chipMissingWords")}
        chipMissingSignalsAriaLabel={t("chipMissingSignals")}
        hasFormHeader={hasFormHeader}
        helperText={helperText}
        groupName={groupName}
        selectionMode={selectionMode}
        errorMessage={errorMessage}
        errorLine={errorLine}
        onCustomChipConfirm={onCustomChipConfirm}
        onCustomChipClose={onCustomChipClose}
        maxSelections={maxSelections}
        selectionCountText={selectionCountText}
        limitReachedAnnouncement={limitReachedAnnouncement}
        className={className}
      />
    );
  },
);

MultiSelectContainer.displayName = "MultiSelect";

export default MultiSelectContainer;
