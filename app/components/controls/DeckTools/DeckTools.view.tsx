"use client";

import type { MouseEvent, Ref } from "react";
import Icon from "../../asset/icon";
import type { DeckToolsViewProps } from "./DeckTools.types";

/** The icons fill their frames differently, so these two gaps look the same. */
const ICON_GAP_CLASS = { search: "gap-[var(--space-150)]", add: "gap-[5px]" };

function ToolButton({
  icon,
  label,
  onClick,
  buttonRef,
}: {
  icon: "search" | "add";
  label: string;
  onClick: (_event: MouseEvent<HTMLButtonElement>) => void;
  buttonRef?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onClick}
      className={`relative flex h-11 shrink-0 cursor-pointer items-center ${ICON_GAP_CLASS[icon]} rounded-full px-[var(--space-200)] text-x-small-label text-[color:var(--color-content-default-tertiary)] outline-none hover:text-[color:var(--color-content-default-brand-primary)] focus-visible:text-[color:var(--color-content-default-brand-primary)] before:pointer-events-none before:absolute before:inset-x-0 before:inset-y-[7px] last:before:right-[var(--space-200)] before:rounded-full before:content-[''] focus-visible:before:shadow-[var(--shadow-focus-default)]`}
    >
      <Icon name={icon} size={14} />
      {label}
    </button>
  );
}

export function DeckToolsView({
  name,
  copy,
  open,
  onOpen,
  onClose,
  query,
  onQueryChange,
  onKeyDown,
  isPointerFocused,
  onMouseDown,
  onBlur,
  countLabel,
  announcement,
  inputRef,
  searchButtonRef,
  onWriteOne,
}: DeckToolsViewProps) {
  return (
    <div
      className="flex h-11 w-full min-w-0 items-center justify-between gap-[var(--space-400)]"
      data-figma-node="27622:415884"
    >
      <h2
        className={`min-w-0 text-x-small-paragraph text-[color:var(--color-content-default-tertiary)] ${
          open ? "shrink-0 max-md:hidden" : ""
        }`}
      >
        <span className="max-sm:hidden">{name}</span>
        <span className="sm:hidden">{copy.shortName}</span>
      </h2>
      {open ? (
        <div
          className={`relative flex h-11 min-w-0 flex-1 items-center rounded-full bg-[var(--color-surface-default-secondary)] pl-[var(--space-400)] md:h-[30px] ${
            isPointerFocused
              ? ""
              : "has-[input:focus-visible]:shadow-[var(--shadow-focus-default)]"
          }`}
        >
          <Icon
            name="search"
            size={16}
            className="shrink-0 text-[color:var(--color-content-default-brand-primary)]"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            onKeyDown={onKeyDown}
            onMouseDown={onMouseDown}
            onBlur={onBlur}
            aria-label={copy.label}
            placeholder={copy.label}
            autoComplete="off"
            className="h-full min-w-0 flex-1 appearance-none text-ellipsis bg-transparent pl-[var(--space-200)] pr-[var(--space-300)] text-medium-paragraph text-[color:var(--color-content-default-brand-primary)] caret-[color:var(--color-content-default-primary)] outline-none placeholder:text-[color:var(--color-content-default-tertiary)] placeholder-shown:pr-0 md:text-x-small-paragraph [&::-webkit-search-cancel-button]:hidden"
          />
          {countLabel ? (
            <span
              aria-hidden="true"
              className="shrink-0 text-x-small-paragraph text-[color:var(--color-content-default-tertiary)]"
            >
              {countLabel}
            </span>
          ) : null}
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.close}
            className="relative flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[color:var(--color-content-default-brand-primary)] outline-none hover:text-[color:var(--color-content-default-primary)] focus-visible:shadow-[var(--shadow-focus-default)] md:h-[30px] md:after:absolute md:after:-inset-y-[7px] md:after:inset-x-0 md:after:content-['']"
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      ) : (
        <div className="-mr-[var(--space-200)] flex shrink-0 items-center md:gap-[var(--space-300)]">
          <ToolButton
            icon="search"
            label={copy.open}
            onClick={onOpen}
            buttonRef={searchButtonRef}
          />
          {onWriteOne ? (
            <ToolButton icon="add" label={copy.writeOne} onClick={onWriteOne} />
          ) : null}
        </div>
      )}
      <span role="status" className="sr-only">
        {announcement}
      </span>
    </div>
  );
}
