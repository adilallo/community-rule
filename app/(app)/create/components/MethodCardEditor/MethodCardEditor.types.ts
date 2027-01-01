import type { Ref, RefObject } from "react";
import type { MethodCardWorkingCopy } from "../../../../../lib/create/methodCardWorkingCopy";
import type { AddCustomFieldType } from "../../../../components/controls/AddCustomField";
import type cardDialogMessages from "../../../../../messages/en/create/customRule/cardDialog.json";

export type CardDialogCopy = typeof cardDialogMessages;

/** Changes run against the newest copy, so a slow upload keeps later words. */
export type ChangeMethodCard = (
  _change: (_copy: MethodCardWorkingCopy) => MethodCardWorkingCopy,
) => void;

export interface MethodCardEditorProps {
  /** The card as it was when it opened. */
  opened: MethodCardWorkingCopy;
  copy: MethodCardWorkingCopy;
  inRule: boolean;
  /** The words so far would survive a reload. */
  draftSaved: boolean;
  /** Holds the way back to the list while a section is open, else `null`. */
  backRef?: Ref<(() => void) | null>;
  onChange: ChangeMethodCard;
  /** Asks first when there are words to lose. */
  onClose: () => void | Promise<void>;
  onSave: () => void;
  onDeselect: () => void;
  /** Says that the card does not suit the group. `reason` then says why. */
  against?: string;
  /** Why the deck recommends this card, or why not. */
  reason?: string;
  alternative?: {
    label: string;
    name: string;
    reason: string;
    onOpen: () => void;
  };
}

export type MethodCardEditorPlace =
  | { view: "list" }
  | { view: "part"; partId: string }
  | { view: "name" }
  | { view: "pickKind" };

export type MethodCardRow = {
  partId: string;
  title: string;
  line: string;
  finished: boolean;
  hasNewTick: boolean;
  stateText: string;
};

export type LibraryNote = "changed" | "restored" | null;

export interface MethodCardEditorViewProps {
  words: CardDialogCopy;
  place: MethodCardEditorPlace;
  copy: MethodCardWorkingCopy;
  opened: MethodCardWorkingCopy;
  /** A card written as a name and one text, instead of a list of sections. */
  isOneText: boolean;
  showsSummary: boolean;
  inRule: boolean;
  changed: boolean;
  canSave: boolean;
  draftSaved: boolean;
  rows: MethodCardRow[];
  canAddPart: boolean;
  /** Sections whose file is still on its way. */
  runningPartIds: readonly string[];
  /** Said out loud after a button that changes the page around it. */
  spoken: string;
  libraryNote: LibraryNote;
  against?: MethodCardEditorProps["against"];
  reason: string;
  alternative?: MethodCardEditorProps["alternative"];
  bodyRef: RefObject<HTMLDivElement | null>;
  onChange: ChangeMethodCard;
  onConsensusLevel: (_level: number) => void;
  onUploadFile: (_partId: string, _file: File) => Promise<{ url: string }>;
  onAddSummary: () => void;
  onOpenPart: (_partId: string) => void;
  onOpenName: () => void;
  onOpenPickKind: () => void;
  onPickKind: (_kind: AddCustomFieldType) => void;
  onBack: () => void;
  onNext?: () => void;
  /** Only for a section the community added. */
  onRemovePart?: () => void;
  onMovePart: (_by: -1 | 1) => void;
  canMove: { up: boolean; down: boolean };
  onGoBackToLibrary: () => void;
  onUndoLibrary: () => void;
  onClose: () => void | Promise<void>;
  onSave: () => void;
  onDeselect: () => void;
}
