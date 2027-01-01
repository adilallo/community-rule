import type { RefObject } from "react";
import type { AddCustomFieldType } from "../../../../components/controls/AddCustomField";
import type { CustomMethodCardFieldBlock } from "../../../../../lib/create/customMethodCardFieldBlocks";
import type { MethodCardWizardInitialValues } from "../../../../../lib/create/methodCardWizardPrefill";
import type wizardMessages from "../../../../../messages/en/create/customRule/customMethodCardWizard.json";
import type { UploadSectionFile } from "../../hooks/useRunningUploads";
import type {
  CardDialogCopy,
  MethodCardRow,
} from "../MethodCardEditor/MethodCardEditor.types";

export type CustomMethodCardWizardPayload = {
  title: string;
  description: string;
  fieldBlocks: CustomMethodCardFieldBlock[];
};

export interface CustomMethodCardWizardProps {
  isOpen: boolean;
  onClose: () => void;
  /** When set, seeds title, description, and field blocks; wizard still starts at step 1. */
  initialValues?: MethodCardWizardInitialValues | null;
  /** What was typed before a reload. Discard goes back to `initialValues`. */
  changedValues?: MethodCardWizardInitialValues | null;
  /** Called with what is typed so far, or null once nothing differs. */
  onChange?: (_payload: CustomMethodCardWizardPayload | null) => void;
  /** Called when the user completes step 3; parent assigns id and persists state. */
  onFinalize: (payload: CustomMethodCardWizardPayload) => void;
  /** Called when the user leaves the wizard early and keeps what they changed. */
  onKeep: (payload: CustomMethodCardWizardPayload) => void;
  /**
   * Stores a section's file. Without it the file goes to `POST /api/uploads`
   * with purpose `customMethodAttachment`.
   */
  onPersistCustomUploadFile?: UploadSectionFile;
}

export type CustomMethodCardWizardPlace =
  | { view: "steps" }
  | { view: "pickKind" }
  | { view: "part"; partId: string };

export interface CustomMethodCardWizardViewProps {
  copy: typeof wizardMessages;
  words: CardDialogCopy;
  place: CustomMethodCardWizardPlace;
  wizardStep: 1 | 2 | 3;
  /** The value already has a name, so no step calls it new. */
  isExisting: boolean;
  title: string;
  description: string;
  rows: MethodCardRow[];
  canAddPart: boolean;
  /** The open section. */
  part: CustomMethodCardFieldBlock | null;
  isUploading: boolean;
  canMove: { up: boolean; down: boolean };
  /** Said out loud after a move. */
  spoken: string;
  nextLabel: string;
  nextDisabled: boolean;
  /** False on an unnamed value, where the right button is Cancel. */
  canGoOn: boolean;
  canGoOnMessage: string;
  bodyRef: RefObject<HTMLDivElement | null>;
  onTitleChange: (_value: string) => void;
  onDescriptionChange: (_value: string) => void;
  onOpenPart: (_partId: string) => void;
  onOpenPickKind: () => void;
  onPickKind: (_kind: AddCustomFieldType) => void;
  onPartChange: (_change: Partial<CustomMethodCardFieldBlock>) => void;
  onUploadFile: UploadSectionFile;
  onMovePart: (_by: -1 | 1) => void;
  /** Missing on a section every value keeps. */
  onRemovePart?: () => void;
  onHeaderBack: () => void;
  onDismiss: () => void;
  onStepBack: () => void;
  onNext: () => void;
}
