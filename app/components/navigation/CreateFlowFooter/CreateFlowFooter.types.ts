import type { ProportionBarState } from "../../progress/ProportionBar/ProportionBar.types";

/**
 * Type definitions for CreateFlowFooter component
 *
 * Footer component for the create rule flow with progress bar and buttons.
 */
export interface CreateFlowFooterProps {
  /**
   * The second button (typically "Next" button) to display on the right side
   */
  secondButton?: React.ReactNode;
  /**
   * A line beside the second button. Pass an empty string while there is
   * nothing to say: only a change to a line already in the page is read out.
   */
  message?: string;
  /** Shorter words for below 640. */
  shortMessage?: string;
  /** Id for the second button's `aria-describedby`. */
  messageId?: string;
  /**
   * Whether to show the progress bar
   * @default true
   */
  hasProgressBar?: boolean;
  /**
   * `ProportionBar` state when the bar is shown (driven by create-flow step).
   * @default "1-0"
   */
  proportionBarProgress?: ProportionBarState;
  /**
   * Back button click. Without it there is no Back button.
   */
  onBackClick?: () => void;
  /**
   * Label of the left button.
   * @default "Back"
   */
  backLabel?: string;
  /**
   * Keeps Back in its place, turned off.
   * @default false
   */
  backDisabled?: boolean;
  /**
   * With `backDisabled`, keeps Back's own color, for a wait the person should
   * be able to read through.
   * @default false
   */
  isBackReadable?: boolean;
  /**
   * Smaller words on Back below 640, at the same height. For a step with two
   * long buttons beside it.
   * @default false
   */
  smallBackOnPhones?: boolean;
  /**
   * Additional CSS classes
   */
  className?: string;
  /**
   * Accessible name for the footer landmark.
   */
  footerAriaLabel?: string;
}

/** The words beside the second button. A new `key` for each change. */
export interface FooterLine {
  key: number;
  message?: string;
  shortMessage?: string;
  fadesIn: boolean;
}

export interface CreateFlowFooterViewProps extends Omit<
  CreateFlowFooterProps,
  "message" | "shortMessage"
> {
  line: FooterLine;
  /** The words that just changed, on their way out. */
  leavingLine: FooterLine | null;
  backLabel: string;
}
