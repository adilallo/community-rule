import type { UploadStateValue } from "../../../../lib/propNormalization";

export interface UploadProps {
  /**
   * Figma state axis. The control moves to `dragover` by itself while a file
   * is held over it.
   * @default "default"
   */
  state?: UploadStateValue;
  /**
   * Show the label. The upload step uses the control with this off.
   * Defaults to true when `label` is set.
   */
  hasLabel?: boolean;
  /**
   * Label text displayed above the upload component
   */
  label?: string;
  /**
   * Whether to show help icon next to label
   * @default true
   */
  hasHelpIcon?: boolean;
  /**
   * Copy beside the upload button (Figma Flow — Upload `20094:41524`).
   * @default "Add image from your device"
   */
  hintText?: string;
  /**
   * Label on the upload control. Defaults to the chrome “Upload” string.
   * Pass “Replace” or “Add more” for the uploaded state.
   */
  buttonLabel?: string;
  /**
   * Round preview of the selected file (Figma Has Preview).
   */
  previewSrc?: string;
  previewAlt?: string;
  fileName?: string;
  /**
   * Callback when upload button is clicked
   */
  onClick?: () => void;
  /**
   * Dropped files. Same checks as pick belong in the caller.
   */
  onFiles?: (_files: FileList) => void;
  /**
   * Polite live region for start/finish (WCAG 4.1.3).
   */
  statusMessage?: string;
  /**
   * Fill the column instead of stopping at 474px.
   */
  fullWidth?: boolean;
  /**
   * `medium` in a dialog, where every button is 38 tall.
   * @default "large"
   */
  buttonSize?: "medium" | "large";
  /**
   * Additional CSS classes
   */
  className?: string;
}

export interface UploadViewProps {
  state: UploadStateValue;
  hasLabel: boolean;
  label?: string;
  hasHelpIcon: boolean;
  hintText: string;
  hintId: string;
  uploadButtonLabel: string;
  previewSrc?: string;
  previewAlt: string;
  onPreviewError: () => void;
  fileName?: string;
  onClick?: () => void;
  onDragOver: (_event: React.DragEvent<HTMLDivElement>) => void;
  onDragLeave: (_event: React.DragEvent<HTMLDivElement>) => void;
  onDrop: (_event: React.DragEvent<HTMLDivElement>) => void;
  statusMessage?: string;
  fullWidth?: boolean;
  buttonSize: "medium" | "large";
  className: string;
}
