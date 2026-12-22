import type { RefObject } from "react";
import type { CreateModalBackdropVariant } from "../Create/CreateModalFrame.view";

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
  className?: string;
  backdropVariant?: CreateModalBackdropVariant;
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
  saveFailedTitle: string;
  saveFailedDescription: string;
  closeDialogAriaLabel: string;
};

export type RecordAgreementViewProps = {
  isOpen: boolean;
  onClose: () => void;
  className: string;
  backdropVariant: CreateModalBackdropVariant;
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
  saveFailed: boolean;
};
