import type { ReactNode, RefCallback } from "react";

export interface CreateModalBodyProps {
  title?: string;
  description?: ReactNode;
  titleId?: string;
  /** Replaces the title and description. */
  header?: ReactNode;
  children?: ReactNode;
}

export interface CreateModalBodyViewProps extends CreateModalBodyProps {
  /** True while part of the body is still below the visible area. */
  hasMore: boolean;
  /** True while the body is taller than its visible area. */
  scrolls: boolean;
  /** Placed at the very end of the body, to see whether it is in view. */
  endRef: RefCallback<HTMLDivElement>;
}
