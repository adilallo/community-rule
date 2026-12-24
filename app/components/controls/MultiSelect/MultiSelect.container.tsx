"use client";

import { memo } from "react";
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

    return (
      <MultiSelectView
        label={label}
        hasHelpIcon={hasHelpIcon}
        size={size}
        palette={palette}
        options={options}
        onChipClick={onChipClick}
        onAddClick={onAddClick}
        hasAddButton={hasAddButton}
        addButtonText={addButtonText}
        hasCompactAddButton={hasCompactAddButton}
        flag={flag}
        note={note}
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
