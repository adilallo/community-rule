import type { RefObject } from "react";
import type { DeckToolsCopy } from "../../controls/DeckTools";

export interface CardStackItem {
  id: string;
  label: string;
  supportText?: string;
  recommended?: boolean;
  /** What the card covers. The search reads it and no card shows it. */
  part?: string;
}

/** Words of the tile that ends every deck. `{name}` is what was searched for. */
export interface CardStackOwnCardCopy {
  label: string;
  hint: string;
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
  /**
   * `default` is three across from 1024, two from 640 and one on phones; See
   * all is two across in the reading measure. `singleStack` is one column of
   * full-width rows until See all. Every card on a deck is as tall as the
   * tallest one.
   */
  layout?: "default" | "singleStack";
  /**
   * Max recommended cards in compact (non-expanded) mode. Default 7.
   */
  compactRecommendedLimit?: number;
  /**
   * Turns the cards into gray shapes while their order is being worked out,
   * with these words for screen readers.
   */
  loadingLabel?: string;
  /** Names the full deck in the row above it. */
  deckName?: string;
  /** With `deckName`, puts the search row above the full deck. */
  searchCopy?: DeckToolsCopy;
  /**
   * For a page that puts the deck in another place on See all. The new deck
   * then takes the focus and starts at its top, as one that stayed would.
   */
  focusSearchOnMount?: boolean;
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
  layout: "default" | "singleStack";
  compactRecommendedLimit: number;
  compactCardIds: string[] | undefined;
  className: string;
  loadingLabel: string;
  /** The deck was first drawn as gray shapes, so its cards fade in. */
  cameLate: boolean;
  ownCard?: CardStackOwnCardCopy;
  onWriteOwnCard?: (name: string) => void;
  deckName: string;
  searchCopy?: DeckToolsCopy;
  searchOpen: boolean;
  onSearchOpen: () => void;
  onSearchClose: () => void;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  listRef: RefObject<HTMLDivElement | null>;
  toolsRef: RefObject<HTMLDivElement | null>;
  searchButtonRef: RefObject<HTMLButtonElement | null>;
}
