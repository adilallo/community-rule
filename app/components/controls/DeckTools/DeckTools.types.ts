import type { KeyboardEvent, MouseEvent, RefObject } from "react";

export interface DeckToolsCopy {
  /** In place of the name where the full one does not fit beside the buttons. */
  shortName: string;
  /** The button that opens the field. */
  open: string;
  writeOne: string;
  /** Names the field for a screen reader. */
  label: string;
  close: string;
  /** `{count}` is how many were found. */
  found: string;
  foundOne: string;
  /** Said when nothing was found. `{name}` is what was searched for. */
  none: string;
  /** Stands under `none` where the list was. */
  noneHint: string;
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
  onWriteOne?: () => void;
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
  onWriteOne?: () => void;
}
