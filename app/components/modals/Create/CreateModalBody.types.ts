import type { ReactNode, RefCallback } from "react";

export interface CreateModalBodyProps {
  title?: string;
  description?: ReactNode;
  titleId?: string;
  /** Replaces the title and description. */
  header?: ReactNode;
  children?: ReactNode;
  /**
   * Which part of the dialog this is. When it changes, the heading and the
   * content fade in and the frame around them holds still.
   */
  section?: string;
}

export interface CreateModalBodyViewProps extends CreateModalBodyProps {
  /** True once another section was shown before this one. */
  fadesIn: boolean;
  /** True while part of the body is still below the visible area. */
  hasMore: boolean;
  /** True while the body is taller than its visible area. */
  scrolls: boolean;
  /** True while the title is so tall that it scrolls with the content. */
  titleScrolls: boolean;
  /** Placed at the very end of the body, to see whether it is in view. */
  endRef: RefCallback<HTMLDivElement>;
}
