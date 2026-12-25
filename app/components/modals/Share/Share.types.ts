import type { ClipboardEvent, RefObject } from "react";
import type {
  RuleShareSettings,
  SharePerson,
} from "../../../../lib/ruleShareTypes";

export type SharePhase = "idle" | "confirm" | "remove" | "turnOff";

/** The dialog itself, its full list of people, or one of its two questions. */
export type SharePart = "share" | "everyone" | "remove" | "turnOff";

export type ShareProps = {
  isOpen: boolean;
  onClose: () => void;
  ruleId?: string | null;
  /** Story / test seed. Skips the share API when set. */
  previewSettings?: RuleShareSettings;
  onRequestLogin?: () => void;
  className?: string;
};

/**
 * What came of the last press of Send invitations. "field" is about the words
 * typed in, "send" is a limit or a lost connection, "sent" is good news.
 */
export type ShareInviteMessage = {
  kind: "field" | "send" | "sent";
  text: string;
};

export type ShareCopy = {
  title: string;
  addPeoplePlaceholder: string;
  invite: string;
  inviteShort: string;
  inviteInvalid: string;
  inviteInvalidOne: string;
  inviteInvalidMany: string;
  inviteDuplicate: string;
  inviteRepeatOne: string;
  inviteRepeatMany: string;
  inviteSent: string;
  inviteSentOne: string;
  inviteSentMany: string;
  inviteFailed: string;
  inviteRestFailed: string;
  inviteUnknown: string;
  inviteRestUnknown: string;
  inviteRuleLimit: string;
  inviteDayLimit: string;
  inviteAskOrganizer: string;
  inviteRateLimited: string;
  inviteRateLimitedOne: string;
  peopleWithAccess: string;
  you: string;
  canEdit: string;
  canRead: string;
  inviteUnsent: string;
  inviteSending: string;
  overflowReaders: string;
  overflowReadersOne: string;
  everyoneTitle: string;
  everyoneBackAriaLabel: string;
  loading: string;
  whoCanRead: string;
  inviteOnly: string;
  inviteOnlyHint: string;
  anyoneWithLink: string;
  confirmBody: string;
  communityAgreed: string;
  turnOnLink: string;
  turnOffLink: string;
  turnOffTitle: string;
  turnOffBody: string;
  turnOffKeep: string;
  linkHint: string;
  copyLink: string;
  copied: string;
  copiedLive: string;
  copyFailed: string;
  done: string;
  turnOnFailed: string;
  saveFailed: string;
  loadFailed: string;
  retry: string;
  remove: string;
  removeTitle: string;
  removeBody: string;
  removeCancel: string;
  removeFailed: string;
  closeDialogAriaLabel: string;
  accessSelectAriaLabel: string;
};

export type ShareViewProps = {
  isOpen: boolean;
  onClose: () => void;
  part: SharePart;
  className: string;
  dialogRef: RefObject<HTMLDivElement | null>;
  overlayRef: RefObject<HTMLDivElement | null>;
  titleId: string;
  copy: ShareCopy;
  communityName: string;
  inviteFieldRef: RefObject<HTMLInputElement | null>;
  inviteLabel: string;
  inviteValue: string;
  onInviteValueChange: (_value: string) => void;
  onInvitePaste: (_event: ClipboardEvent<HTMLElement>) => void;
  onInvite: () => void;
  inviteBusy: boolean;
  inviteMessage: ShareInviteMessage | null;
  /** Addresses invited by the last press, whose rows say so. */
  justInvited: string[];
  ownerEmail: string;
  ownerInitials: string;
  readers: SharePerson[];
  /** Those with a row in the dialog itself. */
  shownReaders: SharePerson[];
  overflowLabel: string | null;
  onOpenEveryone: () => void;
  onCloseEveryone: () => void;
  selectValue: "private" | "shared_by_link";
  onSelectValue: (_value: string) => void;
  showLinkField: boolean;
  showTurnOffLink: boolean;
  shareUrlDisplay: string;
  onTurnOffLink: () => void;
  onKeepLink: () => void;
  onConfirmTurnOff: () => void;
  turnOffBusy: boolean;
  showConfirm: boolean;
  communityAgreed: boolean;
  onCommunityAgreedChange: (_checked: boolean) => void;
  onTurnOnLink: () => void;
  turnOnBusy: boolean;
  /** What stopped Turn on link, in words. */
  turnOnError: string | null;
  showSaveError: boolean;
  linkCopied: boolean;
  copyFailed: boolean;
  onCopyLink: () => void;
  controlsDisabled: boolean;
  isLoading: boolean;
  showLoadError: boolean;
  showRetryLoad: boolean;
  onRetryLoad: () => void;
  onRemoveReader: (_reader: SharePerson) => void;
  removingReader: SharePerson | null;
  onCancelRemove: () => void;
  onConfirmRemove: () => void;
  removeBusy: boolean;
  showRemoveError: boolean;
};
