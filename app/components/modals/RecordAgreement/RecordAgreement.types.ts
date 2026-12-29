import type { RefObject } from "react";

export type RecordAgreementProps = {
  isOpen: boolean;
  onClose: () => void;
  dateValue: string;
  howValue: string;
  onDateChange: (_value: string) => void;
  onHowChange: (_value: string) => void;
  onSave: () => void;
  saveBusy: boolean;
  saveFailed: boolean;
  /** Save was pressed on a Rule not yet agreed with both fields empty. */
  nothingToSave: boolean;
  className?: string;
};

export type RecordAgreementCopy = {
  title: string;
  description: string;
  dateLabel: string;
  datePlaceholder: string;
  howLabel: string;
  howPlaceholder: string;
  cancel: string;
  save: string;
  saving: string;
  saveFailed: string;
  nothingToSave: string;
  closeDialogAriaLabel: string;
};

export type RecordAgreementViewProps = {
  isOpen: boolean;
  onClose: () => void;
  className: string;
  dialogRef: RefObject<HTMLDivElement | null>;
  overlayRef: RefObject<HTMLDivElement | null>;
  titleId: string;
  copy: RecordAgreementCopy;
  dateValue: string;
  howValue: string;
  onDateChange: (_value: string) => void;
  onHowChange: (_value: string) => void;
  onSave: () => void;
  saveBusy: boolean;
  error: string | null;
};
