import type { ChangeEvent, DragEvent, RefObject } from "react";
import type { LogoUploadStatus } from "../../../hooks";
import type { LogoUploadLayoutValue } from "../../../../lib/propNormalization";

export interface LogoUploadProps {
  /**
   * `panel` is the box of the logo step, `field` the row in a dialog.
   * @default "panel"
   */
  layout?: LogoUploadLayoutValue;
  /** Name of the group for screen readers. A visible label is the caller's. */
  label: string;
  /** The community's name, for the letter shape that stands for no logo. */
  communityName: string;
  /** The logo the community has now. */
  logoUrl?: string | null;
  /** The file behind `logoUrl` has been deleted. */
  isGone?: boolean;
  /** From `useLogoUpload`. */
  status: LogoUploadStatus;
  /**
   * Line while there is nothing else to say. Defaults to the file types and size.
   */
  hint?: string;
  onFile: (_file: File) => void;
  onCancel: () => void;
  onRetry: () => void;
  onRemove: () => void;
  className?: string;
}

export interface LogoUploadButtonView {
  label: string;
  onClick: () => void;
}

export interface LogoUploadMainButtonView extends LogoUploadButtonView {
  isFilled: boolean;
  opensFiles: boolean;
}

export interface LogoUploadViewProps {
  layout: LogoUploadLayoutValue;
  label: string;
  communityName: string;
  groupRef: RefObject<HTMLDivElement | null>;
  fileInputRef: RefObject<HTMLInputElement | null>;
  accept: string;
  pictureSrc: string | null;
  pictureAlt: string;
  onPictureError: () => void;
  isPictureDimmed: boolean;
  /** From 0 to 1, `null` without a ring. */
  ringProgress: number | null;
  isDraggedOver: boolean;
  mainButton: LogoUploadMainButtonView;
  secondButton: LogoUploadButtonView | null;
  line: string;
  lineId: string;
  lineTone: "hint" | "active" | "error";
  /** The line has nothing to say next to a logo once there is room beside it. */
  isLineOnlyBelow: boolean;
  announcement: string;
  onFileChange: (_event: ChangeEvent<HTMLInputElement>) => void;
  onDragOver: (_event: DragEvent<HTMLDivElement>) => void;
  onDragLeave: (_event: DragEvent<HTMLDivElement>) => void;
  onDrop: (_event: DragEvent<HTMLDivElement>) => void;
  className: string;
}
