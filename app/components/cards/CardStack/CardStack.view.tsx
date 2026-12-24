"use client";

import type { RefObject } from "react";
import Icon from "../../asset/icon";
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

function AlternativeRow({
  prefix,
  alternative,
  onSelect,
}: {
  prefix: string;
  alternative: NonNullable<CardStackItem["alternative"]>;
  onSelect: (_id: string) => void;
}) {
  return (
    <div className="flex min-w-0 flex-col items-start text-x-small-paragraph text-[color:var(--color-content-invert-tertiary)]">
      <span>{prefix}</span>
      <button
        type="button"
        className="cursor-pointer rounded-[var(--radius-100)] text-left text-[color:var(--color-content-invert-primary)] underline underline-offset-2 outline-none focus-visible:shadow-[var(--shadow-focus-default)]"
        onClick={() => onSelect(alternative.id)}
      >
        {alternative.label}
      </button>
      {alternative.reason ? <span>{alternative.reason}</span> : null}
    </div>
  );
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
      className={`flex w-full min-w-0 cursor-pointer flex-col gap-[var(--space-100)] rounded-[var(--radius-200)] border border-solid border-[var(--color-border-default-control)] p-[15px] text-left outline-none hover:border-[var(--color-border-default-brand-primary)] focus-visible:shadow-[var(--shadow-focus-default)] ${className}`}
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

function SearchField({
  placeholder,
  value,
  onChange,
  inputRef,
}: {
  placeholder: string;
  value: string;
  onChange: (_value: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
}) {
  return (
    <div className="relative my-[var(--space-300)] w-full shrink-0">
      <input
        ref={inputRef}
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
  layout,
  compactRecommendedLimit,
  compactCardIds,
  className,
  loadingLabel,
  ownCard,
  onWriteOwnCard,
  searchPlaceholder,
  searchQuery,
  onSearchQueryChange,
  alternativePrefix,
  onAlternativeSelect,
  searchRef,
  toggleRef,
}: CardStackViewProps) {
  const isRows = layout === "singleStack";
  const searched = searchQuery.trim();
  const query = searched.toLowerCase();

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

  const hasOwnTile = Boolean(ownCard && onWriteOwnCard);
  const noMatch = expanded && query.length > 0 && shownCards.length === 0;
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
          {expanded && searchPlaceholder ? (
            <SearchField
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChange={onSearchQueryChange}
              inputRef={searchRef}
            />
          ) : null}
          <div className="w-full min-w-0">
            {expanded && ownCard ? (
              <p
                role="status"
                className={`text-small-paragraph text-[color:var(--color-content-default-tertiary)] ${
                  noMatch ? "mb-[var(--space-300)] break-words" : ""
                }`}
              >
                {noMatch ? withName(ownCard.noMatch) : null}
              </p>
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
                  orientation={isRows ? "horizontal" : "vertical"}
                  className={tileClass(index)}
                  onClick={() => onCardSelect(item.id)}
                  footer={
                    !expanded && item.alternative && onAlternativeSelect ? (
                      <AlternativeRow
                        prefix={alternativePrefix}
                        alternative={item.alternative}
                        onSelect={onAlternativeSelect}
                      />
                    ) : null
                  }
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
