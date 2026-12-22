"use client";

import { memo } from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import MultiSelectView from "./MultiSelect.view";
import type { MultiSelectProps } from "./MultiSelect.types";

/**
 * Figma: "Control / MultiSelect". Labelled set of chips for
 * picking multiple values, with an optional add button for custom entries.
 */
const MultiSelectContainer = memo<MultiSelectProps>(
  ({
    label,
    showHelpIcon = false,
    size: sizeProp = "m",
    palette: paletteProp = "default",
    options,
    onChipClick,
    onAddClick,
    addButton: addButtonProp = true,
    addButtonText,
    addButtonAriaLabel: addButtonAriaLabelProp,
    chipAriaMode = "toggle",
    flag,
    formHeader = true,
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
        showHelpIcon={showHelpIcon}
        size={size}
        palette={palette}
        options={options}
        onChipClick={onChipClick}
        onAddClick={onAddClick}
        addButton={addButtonProp}
        addButtonText={addButtonText}
        flag={flag}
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
        formHeader={formHeader}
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
