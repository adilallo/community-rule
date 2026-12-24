"use client";

import { searchDeckCards } from "../../../../lib/create/searchDeckCards";
import Icon from "../../asset/icon";
import DeckTools from "../../controls/DeckTools";
import Selection from "../Selection";
import type { CardStackItem, CardStackViewProps } from "./CardStack.types";

/** Centers a last row that is not full, two across and three across. */
function lastRowClass(index: number, count: number): string {
  const isLast = index === count - 1;
  const md = isLast && count % 2 === 1 ? "md:max-lg:col-start-2" : "";
  const rest = count % 3;
  if (rest === 1 && isLast) return `${md} lg:col-start-3`;
  if (rest === 2 && index === count - 2) return `${md} lg:col-start-2`;
  return md;
}

function OwnCardTile({
  label,
  hint,
  className,
  onClick,
}: {
  label: string;
  hint: string;
  className: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex w-full min-w-0 cursor-pointer flex-col justify-center gap-[var(--space-100)] rounded-[var(--radius-200)] border border-solid border-[var(--color-border-default-control)] p-[15px] text-left outline-none hover:border-[var(--color-border-default-brand-primary)] focus-visible:shadow-[var(--shadow-focus-default)] ${className}`}
    >
      <span className="flex w-full min-w-0 items-start gap-[var(--space-300)] text-medium-label text-[color:var(--color-content-default-primary)]">
        <span className="min-w-0 flex-1 break-words">{label}</span>
        <Icon
          name="add"
          size={16}
          className="mt-[var(--space-050)] shrink-0 text-[color:var(--color-content-default-brand-primary)]"
        />
      </span>
      <span className="break-words text-small-paragraph text-[color:var(--color-content-default-tertiary)]">
        {hint}
      </span>
    </button>
  );
}

export function CardStackView({
  cards,
  selectedIds,
  onCardSelect,
  expanded,
  onToggleExpand,
  hasMore,
  toggleLabel,
  showLessLabel,
  layout,
  compactRecommendedLimit,
  compactCardIds,
  className,
  loadingLabel,
  ownCard,
  onWriteOwnCard,
  deckName,
  searchCopy,
  searchOpen,
  onSearchOpen,
  onSearchClose,
  searchQuery,
  onSearchQueryChange,
  listRef,
  toolsRef,
  searchButtonRef,
  toggleRef,
}: CardStackViewProps) {
  const isRows = layout === "singleStack";
  const searched = searchQuery.trim();

  const compactCards = (
    compactCardIds && compactCardIds.length > 0
      ? compactCardIds
          .map((id) => cards.find((card) => card.id === id))
          .filter((card): card is CardStackItem => card !== undefined)
      : cards.filter((card) => card.recommended)
  ).slice(0, compactRecommendedLimit);

  const shownCards = expanded
    ? searchDeckCards(cards, searchQuery)
    : compactCards;

  const hasOwnTile = Boolean(ownCard && onWriteOwnCard);
  const noMatch = expanded && searched.length > 0 && shownCards.length === 0;
  const withName = (words: string) => words.replace("{name}", () => searched);
  const tileCount = shownCards.length + (hasOwnTile ? 1 : 0);
  const tileClass = (index: number) => {
    if (isRows || expanded) return "";
    return `md:col-span-2 ${lastRowClass(index, tileCount)}`.trim();
  };

  const columnsClass = isRows
    ? ""
    : expanded
      ? "md:grid-cols-2"
      : "md:grid-cols-4 lg:grid-cols-6";

  return (
    <div
      className={`flex w-full min-w-0 flex-col gap-[var(--space-600)] ${
        expanded && !isRows ? "page-measure" : ""
      } ${className}`}
      data-figma-node="19750:19149"
    >
      {loadingLabel ? (
        <p
          role="status"
          className={`text-small-paragraph text-[color:var(--color-content-default-tertiary)] ${
            isRows ? "" : "text-center"
          }`}
        >
          {loadingLabel}
        </p>
      ) : (
        <>
          {/* The row sticks for as long as this box runs, so See all's button
              stays outside it. While a search is open, the least height and no
              scroll anchoring keep the field still under the person typing. */}
          <div
            ref={listRef}
            className={`flex w-full min-w-0 flex-col gap-[var(--space-300)] ${
              searchOpen ? "min-h-dvh [overflow-anchor:none]" : ""
            }`}
          >
            {expanded && searchCopy ? (
              <div
                ref={toolsRef}
                // A sticky row stops at its scroller's padding, and the column
                // beside the Decisions heading has 40 of it with cards behind.
                className={`sticky top-0 z-20 bg-[var(--color-surface-default-primary)] ${
                  isRows ? "tall:lg:-top-[var(--space-1000)]" : ""
                }`}
              >
                <DeckTools
                  name={deckName}
                  copy={searchCopy}
                  open={searchOpen}
                  onOpen={onSearchOpen}
                  onClose={onSearchClose}
                  query={searchQuery}
                  onQueryChange={onSearchQueryChange}
                  count={shownCards.length}
                  onWriteOne={onWriteOwnCard && (() => onWriteOwnCard(""))}
                  searchButtonRef={searchButtonRef}
                />
              </div>
            ) : null}
            <div
              className={`grid auto-rows-fr grid-cols-1 gap-[var(--space-300)] ${columnsClass}`}
            >
              {shownCards.map((item, index) => (
                <Selection
                  key={item.id}
                  id={item.id}
                  label={item.label}
                  supportText={item.supportText}
                  hasRecommendedTag={item.recommended}
                  selected={selectedIds.includes(item.id)}
                  className={tileClass(index)}
                  onClick={() => onCardSelect(item.id)}
                />
              ))}
              {ownCard && onWriteOwnCard ? (
                <OwnCardTile
                  label={
                    noMatch ? withName(ownCard.noMatchLabel) : ownCard.label
                  }
                  hint={noMatch ? ownCard.noMatchHint : ownCard.hint}
                  className={tileClass(shownCards.length)}
                  onClick={() => onWriteOwnCard(noMatch ? searched : "")}
                />
              ) : null}
            </div>
          </div>
          {hasMore ? (
            <button
              ref={toggleRef}
              type="button"
              onClick={onToggleExpand}
              className="shrink-0 cursor-pointer self-center rounded-full px-[var(--space-400)] py-[9px] text-x-small-label text-[color:var(--color-content-default-primary)] underline outline-none focus-visible:shadow-[var(--shadow-focus-default)]"
            >
              {expanded ? showLessLabel : toggleLabel}
            </button>
          ) : null}
        </>
      )}
    </div>
  );
}
