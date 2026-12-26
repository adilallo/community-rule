/**
 * Wizard viewport frame. From 480px tall the action bar and toasts stay in
 * view (`dvh` tracks mobile browser chrome). Shorter windows scroll as one
 * page, because a pinned bar would cover the step.
 */
export const CREATE_FLOW_VIEWPORT_FRAME_CLASS =
  "relative flex min-h-dvh flex-col tall:h-dvh tall:max-h-dvh tall:min-h-0 tall:overflow-hidden";

/**
 * Design-system scrollbar for create-flow scroll regions (not `scrollbar-hide`).
 * The scroll padding stops the footer fade from covering a control that takes focus.
 */
export const CREATE_FLOW_SCROLL_REGION_CLASS = "scrollbar-design scroll-pb-4";

/** Fade above the action bar, a cue that content continues below the fold. */
export const CREATE_FLOW_FOOTER_SCRIM_CLASS =
  "pointer-events-none absolute inset-x-0 top-0 z-[1] h-2 -translate-y-full bg-gradient-to-t from-[var(--color-surface-default-primary,#000)] to-transparent";

/** Lets the last option rest above the footer fade. */
export const CREATE_FLOW_SCROLL_END_PAD_CLASS = "pb-12";

/**
 * For a centered step whose content changes height while someone uses it: it
 * starts at the highest place instead, 115 from the top of the screen or 93
 * under 640.
 */
export const CREATE_FLOW_STARTS_AT_TOP_CLASS = "before:!flex-none";

/** The row above the footer where a screen puts a notice about the page. */
export const CREATE_FLOW_NOTICES_ID = "create-flow-notices";

/** CSS variable on the step with that row's height, on steps that center. */
export const CREATE_FLOW_NOTICES_HEIGHT = "--create-flow-notices-height";

/** CSS variable on a centered step with the height of the errors it shows. */
export const CREATE_FLOW_ERROR_HEIGHT = "--create-flow-error-height";

/**
 * For a `size="small"` footer button on a step with two long ones: 12px words
 * below 640, so that three fit in a row at 360, and still 38 high like Next.
 */
export const CREATE_FLOW_SMALL_FOOTER_BUTTON_CLASS =
  "max-md:py-[var(--space-300)] md:button-m";

export const CREATE_FLOW_FOOTER_MESSAGE_ID = "create-flow-footer-message";
