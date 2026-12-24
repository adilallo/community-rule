"use client";

import Icon from "../../asset/icon";
import Selection from "../Selection";
import HeaderLockup from "../../type/HeaderLockup";
import type { CardStackItem, CardStackViewProps } from "./CardStack.types";

/** Centers a last row that is not full, in 8 columns and in 12. */
function lastRowClass(index: number, count: number): string {
  const isLast = index === count - 1;
  const md = isLast && count % 2 === 1 ? "md:max-lg:col-start-3" : "";
  const rest = count % 3;
  if (rest === 1 && isLast) return `${md} lg:col-start-5`;
  if (rest === 2 && index === count - 2) return `${md} lg:col-start-3`;
  return md;
}

function StackCard({
  item,
  expanded,
  selected,
  orientation,
  className = "",
  onSelect,
  onAlternativeSelect,
  alternativePrefix,
}: {
  item: CardStackItem;
  expanded: boolean;
  selected: boolean;
  orientation: "horizontal" | "vertical";
  className?: string;
  onSelect: (id: string) => void;
  onAlternativeSelect?: (id: string) => void;
  alternativePrefix: string;
}) {
  const supportText =
    !expanded && !selected && item.compactSupportText
      ? item.compactSupportText
      : item.supportText;
  const { alternative } = item;

  return (
    <div
      className={`flex min-w-0 flex-col gap-[var(--space-100)] ${className}`}
    >
      <Selection
        id={item.id}
        label={item.label}
        supportText={supportText}
        hasRecommendedTag={Boolean(expanded && item.recommended)}
        selected={selected}
        orientation={orientation}
        className="flex-1"
        onClick={() => onSelect(item.id)}
      />
      {!expanded && !selected && alternative && onAlternativeSelect ? (
        <p className="text-x-small-paragraph text-[color:var(--color-content-default-tertiary)]">
          {alternativePrefix}{" "}
          <button
            type="button"
            className="cursor-pointer rounded-[var(--radius-100)] text-[color:var(--color-content-default-primary)] underline outline-none focus-visible:shadow-[var(--shadow-focus-default)]"
            onClick={() => onAlternativeSelect(alternative.id)}
          >
            {alternative.label}
          </button>
        </p>
      ) : null}
    </div>
  );
}

function AddCardTile({
  label,
  ariaLabel,
  className,
  onClick,
}: {
  label: string;
  ariaLabel: string;
  className: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel || undefined}
      className={`flex w-full min-w-0 cursor-pointer items-start gap-[var(--space-200)] rounded-[var(--radius-200)] border border-solid border-[var(--color-border-default-control)] p-[15px] text-left text-medium-label text-[color:var(--color-content-default-primary)] outline-none focus-visible:shadow-[var(--shadow-focus-default)] ${className}`}
    >
      <span className="min-w-0 flex-1">{label}</span>
      <Icon name="add" size={16} className="shrink-0" />
    </button>
  );
}

function SearchField({
  placeholder,
  value,
  onChange,
}: {
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="relative w-full shrink-0">
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="field h-11 pl-[var(--space-300)] pr-[var(--space-1200)]"
      />
      <Icon
        name="search"
        className="pointer-events-none absolute right-[var(--space-300)] top-1/2 -translate-y-1/2 text-[color:var(--color-content-default-tertiary)]"
      />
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
  showLessLabel,
  title,
  description,
  layout,
  compactRecommendedLimit,
  compactCardIds,
  headerLockupSize,
  className,
  showAddCard,
  addCardLabel,
  addCardAriaLabel,
  onAddCard,
  deckLine,
  searchPlaceholder,
  searchQuery,
  onSearchQueryChange,
  alternativePrefix,
  onAlternativeSelect,
}: CardStackViewProps) {
  const isRows = layout === "singleStack";
  const query = searchQuery.trim().toLowerCase();

  const compactCards = (
    compactCardIds && compactCardIds.length > 0
      ? compactCardIds
          .map((id) => cards.find((card) => card.id === id))
          .filter((card): card is CardStackItem => card !== undefined)
      : cards.filter((card) => card.recommended)
  ).slice(0, compactRecommendedLimit);

  const shownCards = expanded
    ? cards.filter((card) =>
        `${card.label} ${card.supportText ?? ""}`.toLowerCase().includes(query),
      )
    : compactCards;

  const hasAddTile = Boolean(showAddCard && onAddCard && addCardLabel);
  const tileCount = shownCards.length + (hasAddTile ? 1 : 0);
  const tileClass = (index: number) => {
    if (isRows || expanded) return "";
    return `col-span-4 ${lastRowClass(index, tileCount)}`.trim();
  };

  const listClass = isRows
    ? "flex flex-col gap-[var(--space-200)] scrollbar-design tall:lg:min-h-0 tall:lg:flex-1 tall:lg:overflow-y-auto"
    : expanded
      ? "grid grid-cols-1 gap-x-[var(--space-600)] gap-y-[var(--space-300)] md:grid-cols-2"
      : "page-cols gap-y-[var(--space-300)]";

  return (
    <div
      className={`flex w-full min-w-0 flex-col gap-[var(--space-600)] ${
        isRows
          ? "tall:lg:h-full tall:lg:max-h-full tall:lg:min-h-0 tall:lg:flex-1 tall:lg:overflow-hidden"
          : expanded
            ? "page-measure"
            : ""
      } ${className}`}
      data-figma-node="19750:19149"
    >
      {title || description ? (
        <HeaderLockup
          title={title}
          description={description}
          justification="centered"
          size={headerLockupSize ?? "L"}
          className="shrink-0"
        />
      ) : null}
      {deckLine && !expanded ? (
        <p
          className={`shrink-0 text-x-small-paragraph text-[color:var(--color-content-default-tertiary)] ${
            isRows ? "" : "page-measure"
          }`}
        >
          {deckLine}
        </p>
      ) : null}
      {expanded && searchPlaceholder ? (
        <SearchField
          placeholder={searchPlaceholder}
          value={searchQuery}
          onChange={onSearchQueryChange}
        />
      ) : null}
      <div className={`w-full min-w-0 ${listClass}`}>
        {shownCards.map((item, index) => (
          <StackCard
            key={item.id}
            item={item}
            expanded={expanded}
            selected={selectedIds.includes(item.id)}
            orientation={isRows ? "horizontal" : "vertical"}
            className={tileClass(index)}
            onSelect={onCardSelect}
            onAlternativeSelect={onAlternativeSelect}
            alternativePrefix={alternativePrefix}
          />
        ))}
        {hasAddTile && onAddCard ? (
          <AddCardTile
            label={addCardLabel}
            ariaLabel={addCardAriaLabel}
            className={tileClass(shownCards.length)}
            onClick={onAddCard}
          />
        ) : null}
      </div>
      {hasMore ? (
        <button
          type="button"
          onClick={onToggleExpand}
          className="shrink-0 cursor-pointer self-center rounded-full px-[var(--space-400)] py-[9px] text-x-small-label text-[color:var(--color-content-default-primary)] outline-none hover:underline focus-visible:shadow-[var(--shadow-focus-default)]"
        >
          {expanded ? showLessLabel : toggleLabel}
        </button>
      ) : null}
    </div>
  );
}
