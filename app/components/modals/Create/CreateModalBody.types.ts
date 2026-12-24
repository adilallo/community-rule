import type { ReactNode, RefObject } from "react";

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
  /** Placed at the very end of the body, to see whether it is in view. */
  endRef: RefObject<HTMLDivElement | null>;
}
