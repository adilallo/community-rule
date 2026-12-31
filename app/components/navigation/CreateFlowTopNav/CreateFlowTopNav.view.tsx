"use client";

import Logo from "../../asset/Logo";
import Button from "../../buttons/Button";
import ListItem from "../../layout/ListItem";
import Popover from "../../modals/Popover";
import type { CreateFlowTopNavViewProps } from "./CreateFlowTopNav.types";

function ChevronDownIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M19 9l-7 7-7-7" />
    </svg>
  );
}

export function CreateFlowTopNavView({
  hasShare = false,
  hasExport = false,
  hasEdit = false,
  hasDuplicate = false,
  hasExit = true,
  saveDraftOnExit = false,
  onLogoClick,
  onShare,
  onSelectExportFormat,
  onEdit,
  onDuplicate,
  onExit,
  duplicateLabel,
  duplicateAriaLabel,
  palette = "default",
  className = "",
  exitButtonText,
  exportMenuOpen,
  setExportMenuOpen,
  exportWrapRef,
  onExportMenuKeyDown,
  exportMenuId,
  exportPopoverMenuAriaLabel,
  exportPopoverPdfLabel,
  exportPopoverZineLabel,
  exportPopoverMarkdownLabel,
  exportPopoverPrintLabel,
  shareLabel,
  exportLabel,
  editLabel,
  shareAriaLabel,
  exportAriaLabel,
  editAriaLabel,
  bannerAriaLabel,
  navAriaLabel,
}: CreateFlowTopNavViewProps) {
  const hasActions = hasShare || hasExport || hasEdit || hasDuplicate;

  return (
    <header
      className={`w-full ${palette === "inverse" ? "" : "bg-[var(--color-surface-default-primary)]"} ${className}`}
      role="banner"
      aria-label={bannerAriaLabel}
    >
      {/* The steps start their titles at a set height on the screen, so with
          only Exit in it the bar keeps its height when text is enlarged. */}
      <nav
        className={`page-container relative flex items-center justify-between ${
          hasActions
            ? "py-[var(--space-300)] md:py-[var(--space-400)]"
            : "min-h-[54px] py-[var(--space-100)] md:min-h-[72px]"
        }`}
        role="navigation"
        aria-label={navAriaLabel}
      >
        {/* Centered in the bar, its words would sit lower than the buttons'. Only
            values this odd put both on one pixel row in Chromium, Firefox and WebKit. */}
        <div className="relative -top-[0.97px] flex md:-top-[2.85px]">
          <Logo
            size={hasActions ? "createFlowTop" : "createFlow"}
            wordmark
            palette={palette}
            onClick={onLogoClick}
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-[var(--space-300)]">
          {hasShare && (
            <Button
              buttonType="outline"
              palette={palette}
              size="small"
              onClick={onShare}
              ariaLabel={shareAriaLabel}
            >
              {shareLabel}
            </Button>
          )}

          {hasExport && onSelectExportFormat ? (
            <div
              className="relative flex [anchor-name:--export] supports-[left:anchor(right)]:static"
              ref={exportWrapRef}
              onKeyDown={onExportMenuKeyDown}
            >
              <Button
                buttonType="outline"
                palette={palette}
                size="small"
                type="button"
                ariaLabel={exportAriaLabel}
                aria-haspopup="menu"
                aria-expanded={exportMenuOpen}
                aria-controls={exportMenuId}
                onClick={() => setExportMenuOpen((o) => !o)}
                trailingIcon={<ChevronDownIcon />}
              >
                {exportLabel}
              </Button>
              {/* This box runs from the page margin to the button's right edge. A
                  menu wider than the box reaches past its right side, never off
                  the screen's left. Without anchors it hangs from the button. */}
              {exportMenuOpen ? (
                <div className="pointer-events-none absolute right-0 top-[calc(100%+var(--space-200))] z-[300] supports-[left:anchor(right)]:left-[var(--page-margin)] supports-[left:anchor(right)]:right-[max(var(--page-margin),anchor(--export_right))] supports-[left:anchor(right)]:top-[calc(anchor(--export_bottom)+var(--space-200))]">
                  <Popover
                    id={exportMenuId}
                    menuAriaLabel={exportPopoverMenuAriaLabel}
                    className="pointer-events-auto ml-auto min-w-[208px]! max-w-[calc(100vw-2*var(--page-margin))]!"
                  >
                    <ListItem
                      showDivider
                      leadingIcon="picture_as_pdf"
                      label={exportPopoverPdfLabel}
                      onClick={() => onSelectExportFormat("pdf")}
                    />
                    <ListItem
                      showDivider
                      leadingIcon="menu_book"
                      label={exportPopoverZineLabel}
                      onClick={() => onSelectExportFormat("zine")}
                    />
                    <ListItem
                      showDivider
                      leadingIcon="markdown_copy"
                      label={exportPopoverMarkdownLabel}
                      onClick={() => onSelectExportFormat("markdown")}
                    />
                    <ListItem
                      showDivider={false}
                      leadingIcon="print"
                      label={exportPopoverPrintLabel}
                      onClick={() => onSelectExportFormat("print")}
                    />
                  </Popover>
                </div>
              ) : null}
            </div>
          ) : null}

          {hasDuplicate && (
            <Button
              buttonType="outline"
              palette={palette}
              size="small"
              onClick={onDuplicate}
              ariaLabel={duplicateAriaLabel ?? duplicateLabel ?? editAriaLabel}
            >
              {duplicateLabel ?? editLabel}
            </Button>
          )}

          {hasEdit && !hasDuplicate && (
            <Button
              buttonType="outline"
              palette={palette}
              size="small"
              onClick={onEdit}
              ariaLabel={editAriaLabel}
            >
              {editLabel}
            </Button>
          )}

          {hasExit && (
            <Button
              buttonType="outline"
              palette={palette}
              size="small"
              type="button"
              onClick={() => void onExit?.({ saveDraft: saveDraftOnExit })}
              ariaLabel={exitButtonText}
            >
              {exitButtonText}
            </Button>
          )}
        </div>
      </nav>
    </header>
  );
}

CreateFlowTopNavView.displayName = "CreateFlowTopNavView";
