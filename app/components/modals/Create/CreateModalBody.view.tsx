"use client";

import type { ReactNode } from "react";
import HeaderLockup from "../../type/HeaderLockup";

export type CreateModalBodySizeValue = "medium" | "small";

export interface CreateModalBodyProps {
  title?: string;
  description?: string;
  /**
   * `medium` is the 28/36 title of the step dialogs, `small` the 20/28 title
   * of the short dialogs (Share, confirm prompts, Delete account).
   * @default "medium"
   */
  size?: CreateModalBodySizeValue;
  titleId?: string;
  /** Replaces the title and description. */
  header?: ReactNode;
  children?: ReactNode;
}

/**
 * Title block and scrolling body of a dialog.
 *
 * Fields run 8px from the dialog's edge on phones and 12px from 640px, and
 * carry 12px of padding of their own. `--field-text-inset` moves their labels
 * and hints in by the same 12px, so all text lines up with the title.
 */
export function CreateModalBody({
  title,
  description,
  size = "medium",
  titleId,
  header,
  children,
}: CreateModalBodyProps) {
  const isSmall = size === "small";
  const hasLockup = Boolean(title || description);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col group-data-short/dialog:overflow-y-auto">
      {header !== undefined ? (
        <div className="shrink-0">{header}</div>
      ) : hasLockup ? (
        <div className="shrink-0 px-5 py-3 md:px-6 [&_h1]:text-balance">
          <HeaderLockup
            title={title ?? ""}
            description={description}
            justification="left"
            size={isSmall ? "S" : "M"}
            titleId={titleId}
          />
        </div>
      ) : null}
      {children ? (
        <div
          className={`scrollbar-design relative flex min-h-0 flex-1 flex-col overflow-x-clip overflow-y-auto px-2 [--field-text-inset:12px] md:px-3 ${
            isSmall ? "gap-3 pb-6" : "gap-[var(--space-600)] pt-2 pb-4"
          } group-data-short/dialog:flex-none group-data-short/dialog:overflow-visible`}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}
