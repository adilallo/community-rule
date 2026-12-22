import type { UploadStateValue } from "../../../../lib/propNormalization";

export interface UploadProps {
  /**
   * Whether the upload component is in active state.
   * When active, button has white background with black text.
   * When inactive, button has dark background with gray text.
   * Prefer `state`. `active={false}` maps to `disabled`.
   * @default true
   */
  active?: boolean;
  /**
   * Figma state axis. Disabled dims the control and turns the button off.
   * `dragover` and `uploading` are also visual states.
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
  showHelpIcon?: boolean;
  /**
   * Copy beside the upload button (Figma Flow — Upload `20094:41524`).
   * @default "Add image from your device"
   */
  hintText?: string;
  /**
   * Label on the upload control. Defaults to the chrome “Upload” string.
   * Pass “Replace” for the uploaded state.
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
   * Additional CSS classes
   */
  className?: string;
}

export interface UploadViewProps {
  state: UploadStateValue;
  hasLabel: boolean;
  label?: string;
  showHelpIcon: boolean;
  hintText: string;
  uploadButtonLabel: string;
  uploadAriaLabel: string;
  previewSrc?: string;
  previewAlt: string;
  fileName?: string;
  onClick?: () => void;
  onDragOver: (_event: React.DragEvent<HTMLDivElement>) => void;
  onDragLeave: (_event: React.DragEvent<HTMLDivElement>) => void;
  onDrop: (_event: React.DragEvent<HTMLDivElement>) => void;
  statusMessage?: string;
  className: string;
}
