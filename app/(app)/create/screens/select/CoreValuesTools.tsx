"use client";

import { useEffect, useRef } from "react";
import Icon from "../../../../components/asset/icon";
import Button from "../../../../components/buttons/Button";
import type messages from "../../../../../messages/en/index";

export type CoreValuesField = "search" | "write";

const NAME_MAX_LENGTH = 48;
/** Gray until hover or focus. On phones it reaches 44 high around a 30 high button without moving anything. */
const TOOL_CLASS =
  "relative before:absolute before:inset-x-0 before:-inset-y-[7px] md:before:hidden enabled:text-[color:var(--color-content-default-tertiary)] enabled:hover:text-[color:var(--color-content-default-brand-primary)] enabled:focus-visible:text-[color:var(--color-content-default-brand-primary)]";

/**
 * The row above the values: the count, then Search and Write a value, or the
 * one field either of them opens.
 * Figma: "Control / Values Tools" (26763:424406)
 */
export function CoreValuesTools({
  copy,
  countText,
  isCountBright,
  atLimit,
  field,
  text,
  onTextChange,
  onOpen,
  onClose,
  onWrite,
}: {
  copy: typeof messages.create.customRule.coreValues.tools;
  countText: string;
  isCountBright: boolean;
  atLimit: boolean;
  field: CoreValuesField | null;
  text: string;
  onTextChange: (_text: string) => void;
  onOpen: (_field: CoreValuesField) => void;
  onClose: () => void;
  onWrite: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const buttonsRef = useRef<HTMLDivElement>(null);
  const closedRef = useRef<CoreValuesField | null>(null);

  useEffect(() => {
    if (field) {
      inputRef.current?.focus();
    } else if (closedRef.current) {
      buttonsRef.current
        ?.querySelector<HTMLButtonElement>(`[data-tool="${closedRef.current}"]`)
        ?.focus();
    }
    closedRef.current = null;
  }, [field]);

  const close = () => {
    closedRef.current = field;
    onClose();
  };

  return (
    <div className="flex h-11 w-full items-center justify-between gap-[17px]">
      <p
        aria-live="polite"
        className={`shrink-0 whitespace-nowrap text-x-small-label motion-change ${
          isCountBright
            ? "text-[color:var(--color-content-default-brand-primary)]"
            : "text-[color:var(--color-content-default-tertiary)]"
        }`}
      >
        <span key={countText} className="motion-fade">
          {countText}
        </span>
      </p>
      {field ? (
        <form
          className="flex h-full min-w-0 flex-1 items-center rounded-[var(--radius-full)] bg-[var(--color-surface-default-secondary)] text-[color:var(--color-content-default-brand-primary)] has-[input:focus-visible]:shadow-[var(--shadow-focus-default)]"
          onSubmit={(event) => {
            event.preventDefault();
            if (field === "write") onWrite();
          }}
        >
          {field === "search" ? (
            <span className="flex h-full w-[42px] shrink-0 items-center pl-[var(--space-300)] md:w-10 md:pl-[var(--space-250)]">
              <Icon name="search" size={16} />
            </span>
          ) : (
            <button
              type="submit"
              aria-label={copy.confirmWrite}
              className="flex h-full w-[42px] shrink-0 cursor-pointer items-center rounded-[var(--radius-full)] pl-[var(--space-300)] focus-visible:shadow-[var(--shadow-focus-default)] focus-visible:outline-none md:w-10 md:pl-[var(--space-250)]"
            >
              <Icon name="check" size={16} />
            </button>
          )}
          {/* The 3px under the words put them on one baseline with the smaller count. */}
          <input
            ref={inputRef}
            type={field === "search" ? "search" : "text"}
            value={text}
            maxLength={NAME_MAX_LENGTH}
            autoComplete="off"
            aria-label={
              field === "search" ? copy.searchLabel : copy.writePlaceholder
            }
            placeholder={field === "write" ? copy.writePlaceholder : undefined}
            onChange={(event) => onTextChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Escape") return;
              event.preventDefault();
              close();
            }}
            className="h-full min-w-0 flex-1 bg-transparent pb-[3px] text-medium-paragraph outline-none placeholder:text-[color:var(--color-content-default-tertiary)] [&::-webkit-search-cancel-button]:hidden"
          />
          <button
            type="button"
            aria-label={field === "search" ? copy.closeSearch : copy.closeWrite}
            onClick={close}
            className="flex h-full w-11 shrink-0 cursor-pointer items-center justify-end rounded-[var(--radius-full)] pr-[var(--space-300)] focus-visible:shadow-[var(--shadow-focus-default)] focus-visible:outline-none md:w-[30px] md:pr-[var(--space-250)]"
          >
            <Icon name="close" size={16} />
          </button>
        </form>
      ) : (
        <div
          ref={buttonsRef}
          className="-mr-[var(--space-250)] flex items-center gap-[var(--space-050)] md:gap-[var(--space-150)]"
        >
          <Button
            buttonType="ghost"
            size="small"
            data-tool="search"
            className={`${TOOL_CLASS} !gap-[var(--space-150)] !pr-[var(--space-200)]`}
            leadingIcon={<Icon name="search" />}
            onClick={() => onOpen("search")}
          >
            {copy.search}
          </Button>
          <Button
            buttonType="ghost"
            size="small"
            data-tool="write"
            className={`${TOOL_CLASS} !gap-[5px] !pl-[var(--space-200)] disabled:!bg-transparent`}
            leadingIcon={<Icon name="add" />}
            disabled={atLimit}
            onClick={() => onOpen("write")}
          >
            {copy.write}
          </Button>
        </div>
      )}
    </div>
  );
}
