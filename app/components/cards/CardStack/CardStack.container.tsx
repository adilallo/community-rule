"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import { CardStackView } from "./CardStack.view";
import type { CardStackProps } from "./CardStack.types";

const DEFAULT_TOGGLE_LABEL = "See all communication approaches";

/**
 * Figma: "Utility / Card Stack" (19750:19149); canonical code under `cards/`.
 * A deck of {@link Selection} cards with an optional See all / Show less
 * control, ending on a tile for the community's own card. Decisions uses
 * `layout="singleStack"` beside its heading.
 */
const CardStackContainer = memo<CardStackProps>(
  ({
    cards,
    selectedId: controlledSelectedId,
    selectedIds: controlledSelectedIds,
    onCardSelect: controlledOnCardSelect,
    expanded: controlledExpanded,
    onToggleExpand: controlledOnToggleExpand,
    hasMore = true,
    toggleLabel = DEFAULT_TOGGLE_LABEL,
    showLessLabel,
    layout = "default",
    compactRecommendedLimit = 7,
    compactCardIds,
    className = "",
    loadingLabel = "",
    ownCard,
    onWriteOwnCard,
    searchPlaceholder = "",
    alternativePrefix = "",
    onAlternativeSelect,
  }) => {
    const t = useTranslation("controlsChrome");
    const [internalExpanded, setInternalExpanded] = useState(false);
    const [internalSelectedIds, setInternalSelectedIds] = useState<string[]>(
      [],
    );
    const [searchQuery, setSearchQuery] = useState("");
    const searchRef = useRef<HTMLInputElement>(null);
    const toggleRef = useRef<HTMLButtonElement>(null);
    const wasToggledRef = useRef(false);

    const expanded =
      controlledExpanded !== undefined ? controlledExpanded : internalExpanded;

    useEffect(() => {
      if (!expanded) setSearchQuery("");
      if (!wasToggledRef.current) return;
      wasToggledRef.current = false;
      // See all pushes its own button past the new cards, and Show less pulls
      // the page up under it, so either press would leave focus off screen.
      const target = expanded
        ? (searchRef.current ?? toggleRef.current)
        : toggleRef.current;
      target?.focus({ preventScroll: true });
      target?.scrollIntoView?.({ block: "center" });
    }, [expanded]);

    const handleToggleExpand = useCallback(() => {
      wasToggledRef.current = true;
      if (controlledOnToggleExpand) {
        controlledOnToggleExpand();
      } else {
        setInternalExpanded((prev) => !prev);
      }
    }, [controlledOnToggleExpand]);

    const selectedIds =
      controlledSelectedIds !== undefined
        ? controlledSelectedIds
        : controlledSelectedId !== undefined
          ? controlledSelectedId
            ? [controlledSelectedId]
            : []
          : internalSelectedIds;

    const handleCardSelect = useCallback(
      (id: string) => {
        if (controlledOnCardSelect) {
          controlledOnCardSelect(id);
        } else {
          setInternalSelectedIds((prev) =>
            prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
          );
        }
      },
      [controlledOnCardSelect],
    );

    return (
      <CardStackView
        cards={cards}
        selectedIds={selectedIds}
        onCardSelect={handleCardSelect}
        expanded={expanded}
        onToggleExpand={handleToggleExpand}
        hasMore={hasMore}
        toggleLabel={toggleLabel}
        showLessLabel={showLessLabel ?? t("cardStackShowLess")}
        layout={layout}
        compactRecommendedLimit={compactRecommendedLimit}
        compactCardIds={compactCardIds}
        className={className}
        loadingLabel={loadingLabel}
        ownCard={ownCard}
        onWriteOwnCard={onWriteOwnCard}
        searchPlaceholder={searchPlaceholder}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        alternativePrefix={alternativePrefix}
        onAlternativeSelect={onAlternativeSelect}
        searchRef={searchRef}
        toggleRef={toggleRef}
      />
    );
  },
);

CardStackContainer.displayName = "CardStack";

export default CardStackContainer;
