import type { RefObject } from "react";

export interface CardStackItem {
  id: string;
  label: string;
  supportText?: string;
  recommended?: boolean;
  /**
   * One alternative per job, shown inside the compact card. `reason` is the
   * line under it when one of the community's answers chose it.
   */
  alternative?: { id: string; label: string; reason?: string };
}

/** Words of the tile that ends every deck. `{name}` is what was searched for. */
export interface CardStackOwnCardCopy {
  label: string;
  hint: string;
  noMatch: string;
  noMatchLabel: string;
  noMatchHint: string;
}

export interface CardStackProps {
  cards: CardStackItem[];
  selectedId?: string | null;
  selectedIds?: string[];
  onCardSelect?: (id: string) => void;
  expanded?: boolean;
  onToggleExpand?: () => void;
  hasMore?: boolean;
  toggleLabel?: string;
  showLessLabel?: string;
  /**
   * `default` is three across from 1024, two from 640 and one on phones; See
   * all is two across in the reading measure. `singleStack` is one column of
   * full-width rows. Every card on a deck is as tall as the tallest one.
   */
  layout?: "default" | "singleStack";
  /**
   * Max recommended cards in compact (non-expanded) mode. Default 7.
   */
  compactRecommendedLimit?: number;
  /** Stands in for the cards while their order is being worked out. */
  loadingLabel?: string;
  /** See-all search field placeholder. */
  searchPlaceholder?: string;
  /** Line above the alternative's name. */
  alternativePrefix?: string;
  onAlternativeSelect?: (id: string) => void;
  /**
   * Optional explicit list of card ids to render in the compact slot, in
   * order. When provided, this overrides the default
   * `cards.filter(c => c.recommended)` selection — the `recommended` flag
   * then only controls the visual "Recommended" badge. Used by the
   * create-flow card-deck steps so facet scores can pick the compact set
   * (and badge only the truly matched subset). Cards whose ids are not in
   * `cards` are silently dropped.
   */
  compactCardIds?: string[];
  className?: string;
  /** With `onWriteOwnCard`, ends the deck with a tile for the community's own card. */
  ownCard?: CardStackOwnCardCopy;
  /** `name` is the search that matched no card, or empty. */
  onWriteOwnCard?: (name: string) => void;
}

export interface CardStackViewProps {
  cards: CardStackItem[];
  selectedIds: string[];
  onCardSelect: (id: string) => void;
  expanded: boolean;
  onToggleExpand: () => void;
  hasMore: boolean;
  toggleLabel: string;
  showLessLabel: string;
  layout: "default" | "singleStack";
  compactRecommendedLimit: number;
  compactCardIds: string[] | undefined;
  className: string;
  loadingLabel: string;
  ownCard?: CardStackOwnCardCopy;
  onWriteOwnCard?: (name: string) => void;
  searchPlaceholder: string;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  alternativePrefix: string;
  onAlternativeSelect?: (id: string) => void;
  searchRef: RefObject<HTMLInputElement | null>;
  toggleRef: RefObject<HTMLButtonElement | null>;
}
