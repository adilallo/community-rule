import type { RefObject } from "react";

export type DeleteAccountRule = {
  id: string;
  title: string;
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
  exportMarkdown: string;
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
  copy: DeleteAccountCopy;
  understood: boolean;
  onUnderstoodChange: (_checked: boolean) => void;
};
