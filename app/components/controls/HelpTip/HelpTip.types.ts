import type { ReactNode, RefObject } from "react";

export interface HelpTipProps {
  /**
   * The words the icon follows. Inline content only: the icon stays on the
   * line of the last word, so a block here would push it to a line of its own.
   */
  children: ReactNode;
  /** The field's name, read out as "About {name}". */
  name: string;
  /** What the tip says. */
  tip: string;
  className?: string;
}

export interface HelpTipViewProps {
  children: ReactNode;
  tip: string;
  tipId: string;
  open: boolean;
  buttonLabel: string;
  className: string;
  anchorRef: RefObject<HTMLSpanElement | null>;
  buttonRef: RefObject<HTMLButtonElement | null>;
  tipRef: RefObject<HTMLSpanElement | null>;
  onPointerEnter: (_event: React.PointerEvent) => void;
  onPointerLeave: () => void;
  onPointerDown: () => void;
  onFocus: () => void;
  onBlur: (_event: React.FocusEvent) => void;
  onClick: () => void;
}
