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
   * Callback function for Back button click
   */
  onBackClick?: () => void;
  /**
   * Additional CSS classes
   */
  className?: string;
  /**
   * Inner max-width for the progress bar and actions, matching the step
   * content column so the primary button does not drift at wide viewports.
   */
  contentMaxClass?: string;
  /**
   * Accessible name for the footer landmark.
   */
  footerAriaLabel?: string;
}
