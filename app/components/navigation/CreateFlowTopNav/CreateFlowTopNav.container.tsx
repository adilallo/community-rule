"use client";

import {
  memo,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useRouter } from "next/navigation";
import { useTranslation } from "../../../contexts/MessagesContext";
import { CreateFlowTopNavView } from "./CreateFlowTopNav.view";
import type { CreateFlowTopNavProps } from "./CreateFlowTopNav.types";

/**
 * Figma: Utility / CreateFlowTopNav — wizard header (create-flow chrome).
 * Exit, optional share / export / edit; strings in `messages/en/create/topNav.json`.
 * Export menu: Community Rule System — node 21998:22612 (`messages/en/modals/popoverExport.json`).
 */
const CreateFlowTopNavContainer = memo<CreateFlowTopNavProps>(
  ({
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
    exitLabel,
    duplicateLabel,
    duplicateAriaLabel,
    bannerAriaLabel,
    navAriaLabel,
    palette,
    className = "",
  }) => {
    const router = useRouter();
    const t = useTranslation("create.topNav");
    const tPopover = useTranslation("modals.popoverExport");
    const exitButtonText =
      exitLabel ?? (saveDraftOnExit ? t("saveAndExit") : t("exit"));
    const [exportMenuOpen, setExportMenuOpen] = useState(false);
    const exportWrapRef = useRef<HTMLDivElement>(null);
    const exportMenuId = useId();

    const handleExit = useCallback(
      (options?: { saveDraft?: boolean }) => {
        if (onExit) {
          onExit(options);
        } else {
          // Default behavior: navigate to home
          router.push("/");
        }
      },
      [onExit, router],
    );

    const closeExportMenu = () => {
      setExportMenuOpen(false);
      exportWrapRef.current?.querySelector("button")?.focus();
    };

    const handleExportMenuKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
      if (!exportMenuOpen) return;
      if (e.key === "Escape") {
        closeExportMenu();
        return;
      }
      if (e.key === "Tab") {
        setExportMenuOpen(false);
        return;
      }
      const items = Array.from(
        e.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'),
      );
      const current = items.indexOf(document.activeElement as HTMLElement);
      const next = {
        ArrowDown: (current + 1) % items.length,
        ArrowUp: current <= 0 ? items.length - 1 : current - 1,
        Home: 0,
        End: items.length - 1,
      }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      items[next]?.focus();
    };

    useEffect(() => {
      if (!exportMenuOpen) return;
      exportWrapRef.current
        ?.querySelector<HTMLElement>('[role="menuitem"]')
        ?.focus();
    }, [exportMenuOpen]);

    useEffect(() => {
      if (!exportMenuOpen) return;
      const onDoc = (e: MouseEvent) => {
        if (
          exportWrapRef.current &&
          !exportWrapRef.current.contains(e.target as Node)
        ) {
          setExportMenuOpen(false);
        }
      };
      document.addEventListener("mousedown", onDoc);
      return () => document.removeEventListener("mousedown", onDoc);
    }, [exportMenuOpen]);

    return (
      <CreateFlowTopNavView
        hasShare={hasShare}
        hasExport={hasExport}
        hasEdit={hasEdit}
        hasDuplicate={hasDuplicate}
        hasManageStakeholders={hasManageStakeholders}
        saveDraftOnExit={saveDraftOnExit}
        onShare={onShare}
        onSelectExportFormat={
          onSelectExportFormat
            ? (format) => {
                // Before the export, so a dialog it opens hands focus back here.
                closeExportMenu();
                onSelectExportFormat(format);
              }
            : undefined
        }
        onEdit={onEdit}
        onDuplicate={onDuplicate}
        onManageStakeholders={onManageStakeholders}
        onExit={handleExit}
        exitLabel={exitLabel}
        duplicateLabel={duplicateLabel}
        duplicateAriaLabel={duplicateAriaLabel}
        palette={palette}
        className={className}
        exitButtonText={exitButtonText}
        exportMenuOpen={exportMenuOpen}
        setExportMenuOpen={setExportMenuOpen}
        exportWrapRef={exportWrapRef}
        onExportMenuKeyDown={handleExportMenuKeyDown}
        exportMenuId={exportMenuId}
        exportPopoverMenuAriaLabel={tPopover("menuAriaLabel")}
        exportPopoverPdfLabel={tPopover("downloadPdf")}
        exportPopoverMarkdownLabel={tPopover("downloadMarkdown")}
        exportPopoverPrintLabel={tPopover("print")}
        shareLabel={t("share")}
        exportLabel={t("export")}
        editLabel={t("edit")}
        manageStakeholdersLabel={t("manageStakeholders")}
        shareAriaLabel={t("shareAriaLabel")}
        exportAriaLabel={t("exportAriaLabel")}
        editAriaLabel={t("editAriaLabel")}
        manageStakeholdersAriaLabel={t("manageStakeholdersAriaLabel")}
        bannerAriaLabel={bannerAriaLabel ?? t("bannerAriaLabel")}
        navAriaLabel={navAriaLabel ?? t("navAriaLabel")}
      />
    );
  },
);

CreateFlowTopNavContainer.displayName = "CreateFlowTopNav";

export default CreateFlowTopNavContainer;
