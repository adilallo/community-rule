import type { RefObject } from "react";
import type { CreateModalBackdropVariant } from "../Create/CreateModalFrame.view";
import type {
  RuleShareSettings,
  SharePerson,
} from "../../../../lib/ruleShareTypes";

export type SharePhase = "idle" | "confirm" | "error" | "remove";

export type ShareProps = {
  isOpen: boolean;
  onClose: () => void;
  ruleId?: string | null;
  /** Story / test seed. Skips the share API when set. */
  previewSettings?: RuleShareSettings;
  onRequestLogin?: () => void;
  className?: string;
  backdropVariant?: CreateModalBackdropVariant;
};

export type ShareCopy = {
  title: string;
  addPeoplePlaceholder: string;
  invite: string;
  inviteInvalid: string;
  inviteRateLimited: string;
  inviteRateLimitedOne: string;
  peopleWithAccess: string;
  you: string;
  holdsThePen: string;
  canRead: string;
  overflowReaders: string;
  overflowReadersOne: string;
  loading: string;
  whoCanRead: string;
  inviteOnly: string;
  inviteOnlyHint: string;
  anyoneWithLink: string;
  anyoneWithLinkHint: string;
  confirmBody: string;
  communityAgreed: string;
  turnOnLink: string;
  turnOffLink: string;
  linkHint: string;
  copyLink: string;
  copied: string;
  copiedLive: string;
  done: string;
  errorTitle: string;
  errorDescription: string;
  saveErrorTitle: string;
  saveErrorDescription: string;
  loadErrorTitle: string;
  loadErrorDescription: string;
  retry: string;
  remove: string;
  removeTitle: string;
  removeBody: string;
  removeCancel: string;
  removeFailedTitle: string;
  removeFailedDescription: string;
  closeDialogAriaLabel: string;
  accessSelectAriaLabel: string;
};

export type ShareViewProps = {
  isOpen: boolean;
  onClose: () => void;
  className: string;
  backdropVariant: CreateModalBackdropVariant;
  dialogRef: RefObject<HTMLDivElement | null>;
  overlayRef: RefObject<HTMLDivElement | null>;
  titleId: string;
  copy: ShareCopy;
  communityName: string;
  inviteValue: string;
  onInviteValueChange: (_value: string) => void;
  onInvite: () => void;
  inviteBusy: boolean;
  inviteError: string | null;
  ownerEmail: string;
  ownerInitials: string;
  shownReaders: SharePerson[];
  overflowLabel: string | null;
  selectValue: "private" | "shared_by_link";
  onSelectValue: (_value: string) => void;
  showLinkField: boolean;
  shareUrlDisplay: string;
  onTurnOffLink: () => void;
  showConfirm: boolean;
  communityAgreed: boolean;
  onCommunityAgreedChange: (_checked: boolean) => void;
  onTurnOnLink: () => void;
  turnOnDisabled: boolean;
  turnOnBusy: boolean;
  showError: boolean;
  showSaveError: boolean;
  copyEnabled: boolean;
  showCopyLink: boolean;
  linkCopied: boolean;
  onCopyLink: () => void;
  controlsDisabled: boolean;
  isLoading: boolean;
  showLoadError: boolean;
  onRetryLoad: () => void;
  onRemoveReader: (_reader: SharePerson) => void;
  removingReader: SharePerson | null;
  onCancelRemove: () => void;
  onConfirmRemove: () => void;
  removeBusy: boolean;
  showRemoveError: boolean;
};
