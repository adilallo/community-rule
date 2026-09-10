import type { ReactNode, RefObject } from "react";
import type { CreateModalBackdropVariant } from "../Create/CreateModalFrame.view";

export type ShareProps = {
  isOpen: boolean;
  onClose: () => void;
  /** Return `false` when the clipboard write did not succeed. */
  onCopyLink: () => void | boolean | Promise<void | boolean>;
  onEmailShare: () => void;
  onSignalShare: () => void | Promise<void>;
  onSlackShare: () => void | Promise<void>;
  onDiscordShare: () => void | Promise<void>;
  className?: string;
  backdropVariant?: CreateModalBackdropVariant;
};

export type ShareViewProps = ShareProps & {
  dialogRef: RefObject<HTMLDivElement | null>;
  overlayRef: RefObject<HTMLDivElement | null>;
  titleId: string;
  title: string;
  description: string;
  copyLinkLabel: string;
  copiedLabel: string;
  copiedLive: string;
  linkCopied: boolean;
  onCopyLinkClick: () => void | Promise<void>;
  signalLabel: string;
  slackLabel: string;
  discordLabel: string;
  emailLabel: string;
  doneLabel: string;
  closeDialogAriaLabel: string;
  moreOptionsAriaLabel: string;
};

export type ShareChannelTileProps = {
  label: string;
  onClick: () => void | Promise<void>;
  circleClassName: string;
  icon: ReactNode;
  copied?: boolean;
};
