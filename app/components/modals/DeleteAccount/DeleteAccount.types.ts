import type { RefObject } from "react";

export type DeleteAccountRule = {
  id: string;
  title: string;
  /** Shown under the name, such as Draft or Finished. */
  status: string;
  /** They get a PDF by email before the Rule goes. */
  hasInvitedPeople?: boolean;
};

/** Whether `rules` holds everything the account would lose. */
export type DeleteAccountListStatus = "loading" | "failed" | "ready";

export type DeleteAccountProps = {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  busy?: boolean;
  error?: string | null;
  rules: DeleteAccountRule[];
  /** Nothing can be deleted until this is "ready". */
  listStatus: DeleteAccountListStatus;
  onRetryList: () => void;
  onExportPdf: (_id: string) => void;
  onExportMarkdown: (_id: string) => void;
  className?: string;
};

export type DeleteAccountCopy = {
  title: string;
  description: string;
  descriptionInvited: string;
  descriptionNoRules: string;
  yourRules: string;
  listLoading: string;
  listFailed: string;
  listRetry: string;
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
  listStatus: DeleteAccountListStatus;
  onRetryList: () => void;
  listStatusRef: RefObject<HTMLParagraphElement | null>;
  onExportPdf: (_id: string) => void;
  onExportMarkdown: (_id: string) => void;
  className: string;
  dialogRef: RefObject<HTMLDivElement | null>;
  overlayRef: RefObject<HTMLDivElement | null>;
  titleId: string;
  rulesHeadingId: string;
  copy: DeleteAccountCopy;
  description: string;
  workingText: string;
  understood: boolean;
  onUnderstoodChange: (_checked: boolean) => void;
};
