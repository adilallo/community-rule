"use client";

import { useMemo } from "react";
import { createPortal } from "react-dom";
import LiveRegions from "../../../_components/LiveRegions";
import { createOverlayPointerClose } from "./overlayPointerClose";
import { FadeOnClose } from "./FadeOnClose";
import type { CreateModalFrameViewProps } from "./CreateModalFrame.types";

/**
 * Below this height the whole dialog scrolls (`group-data-short/dialog`), or
 * the fixed parts would leave no room for the fields.
 */
const SHORT_WINDOW_PX = 500;

const BACKDROP_CLASS = {
  dim: "before:bg-black/60",
  solid: "before:bg-[var(--color-surface-invert-brand-primary)]",
} as const;

export function CreateModalFrameView({
  isOpen,
  onOverlayClick,
  isJustOpened,
  className = "",
  ariaLabel,
  ariaLabelledBy,
  overlayRef,
  dialogRef,
  children,
  belowCard,
  presentation = "fullscreen",
  backdrop = "dim",
  usePortal = true,
  viewportHeight,
  viewportOffsetTop,
}: CreateModalFrameViewProps) {
  const overlayPointer = useMemo(
    () => createOverlayPointerClose(onOverlayClick, isJustOpened),
    [onOverlayClick, isJustOpened],
  );

  if (!isOpen || (usePortal && typeof document === "undefined")) return null;

  const isBottomSheet = presentation === "bottomSheet";
  // On `/login` the yellow is the page itself, and nothing is behind it.
  const fades = backdrop === "dim";
  const isShort = viewportHeight != null && viewportHeight < SHORT_WINDOW_PX;

  const overlay = (
    // The scrim is a pseudo-element so it still covers the page behind the
    // keyboard while this box shrinks to the visible viewport.
    <div
      ref={overlayRef}
      className={`group/dialog fixed inset-x-0 top-0 z-[9998] flex h-dvh flex-col overflow-y-auto before:fixed before:inset-0 before:-z-10 ${BACKDROP_CLASS[backdrop]} ${
        isBottomSheet ? "justify-end" : ""
      } ${fades ? "motion-dialog" : ""} md:items-center md:justify-start md:gap-6 md:p-6 md:data-short:gap-2 md:data-short:p-2`}
      data-short={isShort ? "" : undefined}
      style={
        viewportHeight != null
          ? { top: viewportOffsetTop ?? 0, height: viewportHeight }
          : undefined
      }
      {...overlayPointer}
      role="presentation"
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        className={`section-clear flex min-h-0 w-full flex-col bg-[var(--color-surface-default-primary)] shadow-[0px_0px_48px_0px_rgba(0,0,0,0.1)] outline outline-1 outline-[var(--color-border-default-secondary)] ${
          isBottomSheet ? "max-h-full rounded-t-[var(--radius-500)]" : "h-full"
        } md:my-auto ${
          belowCard
            ? "md:mb-0 md:min-h-[min(var(--dialog-height,0px),752px,calc(100%-44px))]"
            : "md:min-h-[min(var(--dialog-height,0px),752px,100%)]"
        } md:h-auto md:max-h-[752px] md:w-[560px] md:max-w-full md:rounded-[var(--radius-500)] group-data-short/dialog:overflow-y-auto ${className}`}
      >
        {children}
        <LiveRegions />
      </div>
      {belowCard ? (
        <div
          className={`shrink-0 md:mb-auto ${isBottomSheet ? "" : "max-md:hidden"}`}
          onClick={(e) => e.stopPropagation()}
        >
          {belowCard}
        </div>
      ) : null}
      {fades ? <FadeOnClose /> : null}
    </div>
  );

  return usePortal ? createPortal(overlay, document.body) : overlay;
}
