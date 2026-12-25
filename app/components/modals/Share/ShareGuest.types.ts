import type { RefObject } from "react";
import type { ShareCopy } from "./Share.types";

export type ShareGuestProps = {
  onClose: () => void;
  ruleId: string;
  /** This browser may not share the Rule, so only a login can help. */
  onRequestLogin: () => void;
  onLogInToInvite: () => void;
  onLogInToKeep: () => void;
};

export type ShareGuestCopy = {
  onlyYou: string;
  stopsOn: string;
  worksUntil: string;
  keepLinkBody: string;
  logInToKeep: string;
  checkBoxFirst: string;
  turnOnFailed: string;
  tooManyLinks: string;
  turnOffFailed: string;
  copyFailed: string;
  loadFailed: string;
  logInToInvite: string;
};

export type ShareGuestViewProps = {
  onClose: () => void;
  dialogRef: RefObject<HTMLDivElement | null>;
  overlayRef: RefObject<HTMLDivElement | null>;
  whoCanReadRef: RefObject<HTMLParagraphElement | null>;
  titleId: string;
  copy: ShareCopy & ShareGuestCopy;
  /** Null until the sharing details load. */
  communityName: string | null;
  loadFailed: boolean;
  onRetryLoad: () => void;
  linkOn: boolean;
  /** Both null for a featured Rule, whose link has no last day. */
  stopsOnSentence: string | null;
  worksUntil: string | null;
  communityAgreed: boolean;
  onCommunityAgreedChange: (_checked: boolean) => void;
  turnOnBusy: boolean;
  turnOnError: string | null;
  onTurnOnLink: () => void;
  linkAddress: string;
  linkCopied: boolean;
  copyFailed: boolean;
  onCopyLink: () => void;
  turnOffBusy: boolean;
  turnOffFailed: boolean;
  onTurnOffLink: () => void;
  onLogInToInvite: () => void;
  onLogInToKeep: () => void;
};
