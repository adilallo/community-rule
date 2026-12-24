import type { KeyboardEvent, MouseEvent, RefObject } from "react";

export interface DeckToolsCopy {
  /** The button that opens the field. */
  open: string;
  /** Names the field for a screen reader. */
  label: string;
  close: string;
  /** `{count}` is how many were found. */
  found: string;
  foundOne: string;
  none: string;
}

export interface DeckToolsProps {
  /** Names the list under the row. */
  name: string;
  copy: DeckToolsCopy;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  query: string;
  onQueryChange: (query: string) => void;
  /** How many the search found. */
  count: number;
  searchButtonRef?: RefObject<HTMLButtonElement | null>;
}

export interface DeckToolsViewProps {
  name: string;
  copy: DeckToolsCopy;
  open: boolean;
  onOpen: (event: MouseEvent<HTMLButtonElement>) => void;
  onClose: () => void;
  query: string;
  onQueryChange: (query: string) => void;
  onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  /** Focus came from a pointer, which draws no focus ring. */
  isPointerFocused: boolean;
  onMouseDown: () => void;
  onBlur: () => void;
  countLabel: string;
  announcement: string;
  inputRef: RefObject<HTMLInputElement | null>;
  searchButtonRef: RefObject<HTMLButtonElement | null>;
}
