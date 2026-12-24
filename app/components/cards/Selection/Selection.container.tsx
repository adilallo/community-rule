"use client";

import { memo, useId } from "react";
import { SelectionView } from "./Selection.view";
import type { SelectionProps } from "./Selection.types";

/**
 * Figma: "Card / Selection" (16775:28761). A card that is picked or opened:
 * a deck tile (`vertical`) or a full-width row (`horizontal`).
 */
const SelectionContainer = memo<SelectionProps>(
  ({
    label,
    supportText = "",
    hasRecommendedTag = false,
    selected = false,
    disabled = false,
    orientation = "vertical",
    hasHelpIcon = false,
    statusLine = "",
    footer,
    id,
    className = "",
    onClick,
  }) => {
    const statusLineId = useId();
    const tagId = useId();

    const handleClick = () => {
      if (!disabled) onClick?.();
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handleClick();
      }
    };

    return (
      <SelectionView
        label={label}
        supportText={supportText}
        hasRecommendedTag={hasRecommendedTag}
        selected={selected}
        disabled={disabled}
        orientation={orientation}
        hasHelpIcon={hasHelpIcon}
        statusLine={statusLine}
        statusLineId={statusLineId}
        tagId={tagId}
        footer={footer}
        id={id}
        className={className}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
      />
    );
  },
);

SelectionContainer.displayName = "Selection";

export default SelectionContainer;
