"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useMediaQuery } from "../../../hooks";
import { CardStackView } from "./CardStack.view";
import type { CardStackProps } from "./CardStack.types";

const DEFAULT_TOGGLE_LABEL = "See all communication approaches";

/**
 * Figma: "Utility / Card Stack" (19750:19149); canonical code under `cards/`.
 * A deck of {@link Selection} cards with an optional See all control,
 * ending on a tile for the community's own card. Decisions uses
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
    layout = "default",
    compactRecommendedLimit = 7,
    compactCardIds,
    className = "",
    loadingLabel = "",
    ownCard,
    onWriteOwnCard,
    deckName = "",
    searchCopy,
  }) => {
    const [internalExpanded, setInternalExpanded] = useState(false);
    const [internalSelectedIds, setInternalSelectedIds] = useState<string[]>(
      [],
    );
    const [searchQuery, setSearchQuery] = useState("");
    const [searchOpen, setSearchOpen] = useState(false);
    const mdUp = useMediaQuery("md");
    const listRef = useRef<HTMLDivElement>(null);
    const toolsRef = useRef<HTMLDivElement>(null);
    const searchButtonRef = useRef<HTMLButtonElement>(null);
    const wasToggledRef = useRef(false);

    const expanded =
      controlledExpanded !== undefined ? controlledExpanded : internalExpanded;

    const showListStart = useCallback(() => {
      const list = listRef.current;
      const tools = toolsRef.current;
      if (!list || !tools) return;
      // A stuck row is already in view, so scrolling to it would go nowhere.
      const isStuck =
        tools.getBoundingClientRect().top >
        list.getBoundingClientRect().top + 1;
      if (isStuck) list.scrollIntoView?.({ block: "start" });
      else tools.scrollIntoView?.({ block: "nearest" });
    }, []);

    useEffect(() => {
      if (!expanded || !wasToggledRef.current) return;
      wasToggledRef.current = false;
      // See all goes away with the press, so focus needs a new place.
      searchButtonRef.current?.focus({ preventScroll: true });
      // The page scrolls, or on a wide screen the column the cards are in.
      let box: HTMLElement | null = listRef.current;
      while (box) {
        box.scrollTop = 0;
        box = box.parentElement;
      }
    }, [expanded]);

    // Fewer cards would otherwise leave the matches above the screen.
    useEffect(() => {
      if (searchQuery) showListStart();
    }, [searchQuery, showListStart]);

    // The keyboard takes half a phone, so the row gives up the heading's room.
    useEffect(() => {
      if (searchOpen && !mdUp) {
        listRef.current?.scrollIntoView?.({ block: "start" });
      }
    }, [searchOpen, mdUp]);

    const handleSearchClose = useCallback(() => {
      setSearchQuery("");
      setSearchOpen(false);
    }, []);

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
        layout={layout}
        compactRecommendedLimit={compactRecommendedLimit}
        compactCardIds={compactCardIds}
        className={className}
        loadingLabel={loadingLabel}
        ownCard={ownCard}
        onWriteOwnCard={onWriteOwnCard}
        deckName={deckName}
        searchCopy={searchCopy}
        searchOpen={searchOpen}
        onSearchOpen={() => setSearchOpen(true)}
        onSearchClose={handleSearchClose}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        listRef={listRef}
        toolsRef={toolsRef}
        searchButtonRef={searchButtonRef}
      />
    );
  },
);

CardStackContainer.displayName = "CardStack";

export default CardStackContainer;
