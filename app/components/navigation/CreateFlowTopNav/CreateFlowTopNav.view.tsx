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
  hasManageStakeholders = false,
  saveDraftOnExit = false,
  onShare,
  onSelectExportFormat,
  onEdit,
  onDuplicate,
  onManageStakeholders,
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
  exportPopoverMarkdownLabel,
  exportPopoverPrintLabel,
  shareLabel,
  exportLabel,
  editLabel,
  manageStakeholdersLabel,
  shareAriaLabel,
  exportAriaLabel,
  editAriaLabel,
  manageStakeholdersAriaLabel,
  bannerAriaLabel,
  navAriaLabel,
}: CreateFlowTopNavViewProps) {
  return (
    <header
      className={`w-full ${palette === "inverse" ? "md:section-header-band" : "bg-[var(--color-surface-default-primary)]"} ${className}`}
      role="banner"
      aria-label={bannerAriaLabel}
    >
      <nav
        className="page-container flex items-center justify-between py-[var(--space-300)] md:py-[var(--space-400)]"
        role="navigation"
        aria-label={navAriaLabel}
      >
        <Logo size="createFlowTop" wordmark palette={palette} />

        <div className="flex flex-wrap items-center justify-end gap-[var(--space-300)]">
          {hasShare && (
            <Button
              buttonType="outline"
              palette={palette}
              size="xsmall"
              onClick={onShare}
              ariaLabel={shareAriaLabel}
              className="md:button-s"
            >
              {shareLabel}
            </Button>
          )}

          {hasExport && onSelectExportFormat ? (
            <div
              className="relative flex"
              ref={exportWrapRef}
              onKeyDown={onExportMenuKeyDown}
            >
              <Button
                buttonType="outline"
                palette={palette}
                size="xsmall"
                type="button"
                ariaLabel={exportAriaLabel}
                aria-haspopup="menu"
                aria-expanded={exportMenuOpen}
                aria-controls={exportMenuId}
                onClick={() => setExportMenuOpen((o) => !o)}
                trailingIcon={<ChevronDownIcon />}
                className="md:button-s"
              >
                {exportLabel}
              </Button>
              {exportMenuOpen ? (
                <div className="absolute right-0 top-[calc(100%+var(--space-200))] z-[300]">
                  <Popover
                    id={exportMenuId}
                    menuAriaLabel={exportPopoverMenuAriaLabel}
                  >
                    <ListItem
                      showDivider
                      leadingIcon="picture_as_pdf"
                      label={exportPopoverPdfLabel}
                      onClick={() => onSelectExportFormat("pdf")}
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
              size="xsmall"
              onClick={onDuplicate}
              ariaLabel={duplicateAriaLabel ?? duplicateLabel ?? editAriaLabel}
              className="md:button-s"
            >
              {duplicateLabel ?? editLabel}
            </Button>
          )}

          {hasEdit && !hasDuplicate && (
            <Button
              buttonType="outline"
              palette={palette}
              size="xsmall"
              onClick={onEdit}
              ariaLabel={editAriaLabel}
              className="md:button-s"
            >
              {editLabel}
            </Button>
          )}

          {hasManageStakeholders && onManageStakeholders ? (
            <Button
              buttonType="outline"
              palette={palette}
              size="xsmall"
              type="button"
              onClick={onManageStakeholders}
              ariaLabel={manageStakeholdersAriaLabel}
              className="md:button-s"
            >
              {manageStakeholdersLabel}
            </Button>
          ) : null}

          <Button
            buttonType="outline"
            palette={palette}
            size="xsmall"
            type="button"
            onClick={() => void onExit?.({ saveDraft: saveDraftOnExit })}
            ariaLabel={exitButtonText}
            className="md:button-s"
          >
            {exitButtonText}
          </Button>
        </div>
      </nav>
    </header>
  );
}

CreateFlowTopNavView.displayName = "CreateFlowTopNavView";
