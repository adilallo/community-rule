/**
 * Type definitions for CreateFlowTopNav component
 *
 * Top navigation bar for the create rule flow.
 * Includes logo and action buttons (Share, Export, Edit, Exit).
 */

import type {
  Dispatch,
  KeyboardEventHandler,
  MouseEvent,
  RefObject,
  SetStateAction,
} from "react";

export interface CreateFlowTopNavProps {
  /**
   * Whether to show the Share button
   * @default false
   */
  hasShare?: boolean;
  /**
   * Whether to show the Export button
   * @default false
   */
  hasExport?: boolean;
  /**
   * Whether to show the Edit button
   * @default false
   */
  hasEdit?: boolean;
  /**
   * Whether to show Duplicate instead of Edit (marketing completed demos).
   * @default false
   */
  hasDuplicate?: boolean;
  /**
   * Whether to show the Exit button. Off on Edit your Rule, whose footer has
   * Cancel and Save changes.
   * @default true
   */
  hasExit?: boolean;
  /**
   * When true, exit control is "Save & Exit" and `onExit` receives `{ saveDraft: true }`.
   * When false, shows "Exit" and `{ saveDraft: false }` (caller may confirm data loss).
   * @default false
   */
  saveDraftOnExit?: boolean;
  /** Runs before the logo opens Home. `preventDefault()` keeps the page. */
  onLogoClick?: (_event: MouseEvent<HTMLAnchorElement>) => void;
  /**
   * Callback when Share button is clicked
   */
  onShare?: () => void;
  /**
   * Callback when user picks an export format from the Export menu.
   */
  onSelectExportFormat?: (
    _format: "pdf" | "zine" | "markdown" | "print",
  ) => void;
  /**
   * Callback when Edit button is clicked
   */
  onEdit?: () => void;
  /**
   * Callback when Duplicate button is clicked
   */
  onDuplicate?: () => void;
  /**
   * Override exit button label (e.g. "Return" on marketing demos).
   */
  exitLabel?: string;
  /** Label for Duplicate when {@link hasDuplicate} is true. */
  duplicateLabel?: string;
  duplicateAriaLabel?: string;
  /** Name of the header, for pages outside the create flow. */
  bannerAriaLabel?: string;
  /** Name of the buttons' navigation, for pages outside the create flow. */
  navAriaLabel?: string;
  /**
   * Callback when Exit/Save & Exit button is clicked.
   * When `saveDraftOnExit` is true, called with `{ saveDraft: true }`.
   */
  onExit?: (options?: { saveDraft?: boolean }) => void;
  /**
   * Palette for nav buttons (e.g. "inverse" on completed page to match teal background)
   * @default "default"
   */
  palette?: "default" | "inverse";
  /**
   * Additional CSS classes
   */
  className?: string;
}

/** Resolved copy and menu state; supplied by the container. */
export type CreateFlowTopNavViewProps = CreateFlowTopNavProps & {
  exitButtonText: string;
  exportMenuOpen: boolean;
  setExportMenuOpen: Dispatch<SetStateAction<boolean>>;
  exportWrapRef: RefObject<HTMLDivElement | null>;
  onExportMenuKeyDown: KeyboardEventHandler<HTMLDivElement>;
  exportMenuId: string;
  exportPopoverMenuAriaLabel: string;
  exportPopoverPdfLabel: string;
  exportPopoverZineLabel: string;
  exportPopoverMarkdownLabel: string;
  exportPopoverPrintLabel: string;
  shareLabel: string;
  exportLabel: string;
  editLabel: string;
  shareAriaLabel: string;
  exportAriaLabel: string;
  editAriaLabel: string;
  bannerAriaLabel: string;
  navAriaLabel: string;
};
