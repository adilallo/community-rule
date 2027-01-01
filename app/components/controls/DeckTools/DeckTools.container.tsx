"use client";

import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { DeckToolsView } from "./DeckTools.view";
import type { DeckToolsProps } from "./DeckTools.types";

const TYPING_PAUSE_MS = 600;

/**
 * Figma: "Control / Deck Tools" (27622:415884). The row above a long list:
 * its name, a quiet Search that opens its field in the same row, and Write one.
 */
const DeckToolsContainer = memo<DeckToolsProps>(
  ({
    name,
    copy,
    open,
    onOpen,
    onClose,
    query,
    onQueryChange,
    count,
    searchButtonRef: givenButtonRef,
    onWriteOne,
  }) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const ownButtonRef = useRef<HTMLButtonElement>(null);
    const searchButtonRef = givenButtonRef ?? ownButtonRef;
    const wasOpenRef = useRef(open);
    const [isPointerFocused, setIsPointerFocused] = useState(false);
    const [announcement, setAnnouncement] = useState("");

    // Before paint and inside the press: iOS opens the keyboard only for focus
    // that a tap moved.
    useLayoutEffect(() => {
      if (wasOpenRef.current === open) return;
      wasOpenRef.current = open;
      const target = open ? inputRef.current : searchButtonRef.current;
      target?.focus({ preventScroll: true });
    }, [open, searchButtonRef]);

    const searched = query.trim();
    const countLabel =
      !searched || count === 0
        ? ""
        : count === 1
          ? copy.foundOne
          : copy.found.replace("{count}", String(count));
    const found =
      searched && count === 0
        ? copy.none.replace("{name}", () => searched)
        : countLabel;

    useEffect(() => {
      const timer = setTimeout(() => setAnnouncement(found), TYPING_PAUSE_MS);
      return () => clearTimeout(timer);
    }, [found, query]);

    return (
      <DeckToolsView
        name={name}
        copy={copy}
        open={open}
        onOpen={(event) => {
          // A press from the keyboard has no click count.
          setIsPointerFocused(event.detail > 0);
          onOpen();
        }}
        onClose={onClose}
        query={query}
        onQueryChange={onQueryChange}
        onKeyDown={(event) => {
          if (event.key !== "Escape") return;
          event.preventDefault();
          onClose();
        }}
        isPointerFocused={isPointerFocused}
        onMouseDown={() => setIsPointerFocused(true)}
        onBlur={() => setIsPointerFocused(false)}
        countLabel={countLabel}
        announcement={announcement}
        inputRef={inputRef}
        searchButtonRef={searchButtonRef}
        onWriteOne={onWriteOne}
      />
    );
  },
);

DeckToolsContainer.displayName = "DeckTools";

export default DeckToolsContainer;
