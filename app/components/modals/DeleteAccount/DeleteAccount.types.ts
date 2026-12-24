import type { RefObject } from "react";

export type DeleteAccountRule = {
  id: string;
  title: string;
  /** Shown under the name, such as Draft or Finished. */
  status: string;
};

export type DeleteAccountProps = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  busy?: boolean;
  error?: string | null;
  rules: DeleteAccountRule[];
  onExportPdf: (_id: string) => void;
  onExportMarkdown: (_id: string) => void;
  className?: string;
};

export type DeleteAccountCopy = {
  title: string;
  description: string;
  yourRules: string;
  exportPdf: string;
  exportPdfNamed: string;
  exportMarkdown: string;
  exportMarkdownNamed: string;
  confirmLabel: string;
  confirmHint: string;
  cancel: string;
  confirm: string;
  closeDialogAriaLabel: string;
};

export type DeleteAccountViewProps = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  busy: boolean;
  error: string | null;
  rules: DeleteAccountRule[];
  onExportPdf: (_id: string) => void;
  onExportMarkdown: (_id: string) => void;
  className: string;
  dialogRef: RefObject<HTMLDivElement | null>;
  overlayRef: RefObject<HTMLDivElement | null>;
  titleId: string;
  rulesHeadingId: string;
  copy: DeleteAccountCopy;
  understood: boolean;
  onUnderstoodChange: (_checked: boolean) => void;
};
