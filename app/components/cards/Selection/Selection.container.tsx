"use client";

import { memo, useId, useState } from "react";
import { SelectionView } from "./Selection.view";
import type { SelectionProps, SelectionViewProps } from "./Selection.types";

type SelectionLook = Pick<
  SelectionViewProps,
  "label" | "supportText" | "statusLine" | "selected"
>;

const LOOK_KEYS = ["label", "supportText", "statusLine", "selected"] as const;

/**
 * What fades in: whatever changed on a card that is picked. A card that is
 * let go changes at once.
 */
function useNewOnCard(look: SelectionLook): SelectionViewProps["newOnCard"] {
  const [shown, setShown] = useState({ look, isNew: [] as string[] });
  const changed = LOOK_KEYS.filter((key) => look[key] !== shown.look[key]);
  if (changed.length > 0) {
    setShown({ look, isNew: look.selected ? changed : [] });
  }
  return shown.isNew;
}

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
    statusLine = "",
    id,
    className = "",
    onClick,
  }) => {
    const statusLineId = useId();
    const tagId = useId();
    const newOnCard = useNewOnCard({
      label,
      supportText,
      statusLine,
      selected,
    });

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
        statusLine={statusLine}
        statusLineId={statusLineId}
        tagId={tagId}
        newOnCard={newOnCard}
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
