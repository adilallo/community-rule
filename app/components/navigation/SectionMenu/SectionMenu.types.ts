import type { KeyboardEvent, RefObject } from "react";

export interface SectionMenuItem {
  /** Id of the section's heading, or of the element around it. */
  id: string;
  label: string;
}

export interface SectionMenuProps {
  sections: readonly SectionMenuItem[];
  /** The section the button names and the menu checks. */
  currentId: string;
  /** Wraps the button in an `h2`, for a section's own heading. */
  isHeading?: boolean;
  /** Type, color and size of the name. */
  className?: string;
}

export interface SectionMenuViewProps extends SectionMenuProps {
  menuId: string;
  menuLabel: string;
  isOpen: boolean;
  opensUp: boolean;
  menuMaxHeight: number | undefined;
  rootRef: RefObject<HTMLDivElement>;
  buttonRef: RefObject<HTMLButtonElement>;
  listRef: RefObject<HTMLDivElement>;
  onToggle: () => void;
  onChoose: (_id: string) => void;
  onKeyDown: (_event: KeyboardEvent<HTMLDivElement>) => void;
}
