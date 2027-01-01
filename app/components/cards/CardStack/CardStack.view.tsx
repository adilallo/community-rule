"use client";

import type { ReactNode } from "react";
import { searchDeckCards } from "../../../../lib/create/searchDeckCards";
import Icon from "../../asset/icon";
import Button from "../../buttons/Button";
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
      className={`flex w-full min-w-0 cursor-pointer flex-col gap-[var(--space-150)] rounded-[var(--radius-200)] p-[var(--space-400)] text-left outline-1 -outline-offset-1 outline-[var(--color-border-default-control)] outline-solid card-edge card-fill [--card-edge:var(--color-border-default-brand-primary)] [--card-fill:var(--color-surface-default-secondary)] focus-visible:shadow-[var(--shadow-focus-default)] ${className}`}
    >
      <span className="flex min-h-[var(--card-name-row,0px)] w-full min-w-0 items-start gap-[var(--space-300)] text-medium-label text-[color:var(--color-content-default-primary)]">
        <span className="min-w-0 flex-1 break-words">{label}</span>
        <Icon
          name="add"
          size={16}
          className="mt-[var(--space-050)] shrink-0 text-[color:var(--color-content-default-brand-primary)]"
        />
      </span>
      <span className="max-w-[var(--card-measure,none)] break-words text-small-paragraph text-[color:var(--color-content-default-tertiary)]">
        {hint}
      </span>
    </button>
  );
}

/** Figma: "Section / No match" (30744:587655). It stands in place of the cards. */
function NoMatch({
  title,
  hint,
  buttonLabel,
  onWrite,
}: {
  title: string;
  hint: string;
  buttonLabel: string;
  onWrite?: () => void;
}) {
  return (
    <div className="flex w-full min-w-0 flex-col items-center gap-[var(--space-200)] text-center md:pt-[var(--space-150)]">
      <h3 className="w-full max-w-[560px] font-bricolage-grotesque text-x-small-heading text-[color:var(--color-content-default-primary)] [overflow-wrap:anywhere]">
        {title}
      </h3>
      {onWrite ? (
        <>
          <p className="w-full max-w-[560px] text-medium-paragraph text-[color:var(--color-content-default-tertiary)]">
            {hint}
          </p>
          <Button
            buttonType="outline"
            size="medium"
            onClick={onWrite}
            className="mt-[var(--space-200)]"
          >
            {buttonLabel}
          </Button>
        </>
      ) : null}
    </div>
  );
}

/** Share of the words' width for each gray line. */
const LOADING_LINES = ["w-[98%]", "w-[90%]", "w-[38%]"];

const LOADING_BAR_CLASS =
  "block max-w-full rounded-full bg-[var(--color-border-default-tertiary)]";

/**
 * Figma: "Loading" (26166:210612). The tile it stands for is there unseen and
 * gives it its size, so nothing moves when the words arrive.
 */
function LoadingTile({
  lineClasses,
  isOwnCard = false,
  className,
  children,
}: {
  lineClasses: readonly string[];
  isOwnCard?: boolean;
  className: string;
  children: ReactNode;
}) {
  return (
    <div className={`relative w-full min-w-0 ${className}`}>
      <div className="invisible">{children}</div>
      <div
        className={`absolute inset-0 motion-late rounded-[var(--radius-200)] border border-solid border-[var(--color-border-default-secondary)] px-[15px] pt-[18px] pb-[15px] ${
          isOwnCard ? "" : "bg-[var(--color-surface-default-secondary)]"
        }`}
      >
        {/* A line that does not fit wraps to a column out of sight, so a short
            card never shows half of one. */}
        <div className="flex h-full motion-pulse flex-col flex-wrap content-start gap-y-[10px] overflow-hidden">
          <span className="w-full pb-[var(--space-100)]">
            <span
              className={`h-[14px] ${LOADING_BAR_CLASS} ${
                isOwnCard ? "w-[190px]" : "w-[150px]"
              }`}
            />
          </span>
          {lineClasses.map((width) => (
            <span key={width} className="w-full">
              <span className={`h-[10px] ${LOADING_BAR_CLASS} ${width}`} />
            </span>
          ))}
        </div>
      </div>
    </div>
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
  layout,
  compactRecommendedLimit,
  compactCardIds,
  className,
  loadingLabel,
  cameLate,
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
}: CardStackViewProps) {
  const isRows = layout === "singleStack" && !expanded;
  const isLoading = Boolean(loadingLabel);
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

  const hasNoMatch = expanded && searched.length > 0 && shownCards.length === 0;

  const ownTile =
    ownCard && onWriteOwnCard
      ? (className: string) => (
          <OwnCardTile
            label={ownCard.label}
            hint={ownCard.hint}
            className={className}
            onClick={() => onWriteOwnCard("")}
          />
        )
      : null;
  const tileCount = shownCards.length + (ownTile ? 1 : 0);
  const tileClass = (index: number) => {
    if (isRows || expanded) return "";
    return `md:col-span-2 ${lastRowClass(index, tileCount)}`.trim();
  };

  const columnsClass = isRows
    ? "lg:[--card-measure:490px] lg:[--card-name-row:24px]"
    : expanded
      ? "md:auto-rows-[minmax(138px,1fr)] md:grid-cols-2"
      : "md:grid-cols-4 lg:grid-cols-6";

  return (
    <div
      className={`flex w-full min-w-0 flex-col gap-[var(--space-600)] ${
        expanded ? "page-measure" : ""
      } ${cameLate && !isLoading ? "motion-fade" : ""} ${className}`}
      data-figma-node="19750:19149"
    >
      {loadingLabel ? (
        <p role="status" className="sr-only">
          {loadingLabel}
        </p>
      ) : null}
      {/* The row sticks for as long as this box runs, so See all's button
          stays outside it. While a search is open, the least height and no
          scroll anchoring keep the field still under the person typing. */}
      <div
        ref={listRef}
        inert={isLoading}
        aria-hidden={isLoading || undefined}
        className={`flex w-full min-w-0 flex-col gap-[var(--space-600)] md:gap-[var(--space-300)] ${
          searchOpen ? "min-h-dvh [overflow-anchor:none]" : ""
        }`}
      >
        {expanded && searchCopy ? (
          <div
            ref={toolsRef}
            className={`sticky top-0 z-20 bg-[var(--color-surface-default-primary)] ${
              isLoading ? "invisible" : ""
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
        {hasNoMatch && searchCopy ? (
          <NoMatch
            title={searchCopy.none.replace("{name}", () => searched)}
            hint={searchCopy.noneHint}
            buttonLabel={ownCard?.label ?? ""}
            onWrite={
              ownCard && onWriteOwnCard
                ? () => onWriteOwnCard(searched)
                : undefined
            }
          />
        ) : (
          <div
            // A card scrolled to shows its own edge, and stops under the row.
            className={`grid auto-rows-fr grid-cols-1 gap-[var(--space-300)] ${columnsClass} ${
              expanded
                ? "[&_[data-card-id]]:scroll-mt-[60px]"
                : "[&_[data-card-id]]:scroll-mt-[var(--space-400)]"
            }`}
          >
            {shownCards.map((item, index) => {
              const card = (className: string) => (
                <Selection
                  key={item.id}
                  id={item.id}
                  label={item.label}
                  supportText={item.supportText}
                  hasRecommendedTag={item.recommended}
                  selected={selectedIds.includes(item.id)}
                  className={className}
                  onClick={() => onCardSelect(item.id)}
                />
              );
              return isLoading ? (
                <LoadingTile
                  key={item.id}
                  lineClasses={LOADING_LINES.slice(0, index % 5 === 1 ? 2 : 3)}
                  className={tileClass(index)}
                >
                  {card("")}
                </LoadingTile>
              ) : (
                card(tileClass(index))
              );
            })}
            {isLoading && ownTile ? (
              <LoadingTile
                lineClasses={["w-[83%]"]}
                isOwnCard
                className={tileClass(shownCards.length)}
              >
                {ownTile("")}
              </LoadingTile>
            ) : (
              ownTile?.(tileClass(shownCards.length))
            )}
          </div>
        )}
      </div>
      {hasMore && !expanded ? (
        <div
          inert={isLoading}
          aria-hidden={isLoading || undefined}
          className="relative flex shrink-0 self-center"
        >
          <button
            type="button"
            onClick={onToggleExpand}
            className={`cursor-pointer rounded-full px-[var(--space-400)] py-[9px] text-small-paragraph text-[color:var(--color-content-default-primary)] underline outline-none focus-visible:shadow-[var(--shadow-focus-default)] ${
              isLoading ? "invisible" : ""
            }`}
          >
            {toggleLabel}
          </button>
          {isLoading ? (
            <span className="absolute inset-x-[var(--space-400)] inset-y-0 flex items-center motion-late">
              <span
                className={`h-[10px] w-full motion-pulse ${LOADING_BAR_CLASS}`}
              />
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
