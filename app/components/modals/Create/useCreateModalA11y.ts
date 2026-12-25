"use client";

import type { RefObject } from "react";
import { useLayoutEffect, useRef } from "react";

const FOCUSABLE_SELECTOR =
  'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

const FIELD_SELECTOR =
  'input:not([type="hidden"]):not([type="checkbox"]), textarea';

type OpenDialog = {
  dialogRef: RefObject<HTMLDivElement | null>;
  onCloseRef: RefObject<() => void>;
  trigger: HTMLElement | null;
};

/** Open dialogs, topmost last. Only the last one answers Escape and Tab. */
const openDialogs: OpenDialog[] = [];

/** Every control Tab can reach in the dialog and in the links under its card. */
function tabStops(dialog: HTMLElement): HTMLElement[] {
  const overlay = dialog.parentElement ?? dialog;
  return Array.from(
    overlay.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter(
    (el) =>
      el.tabIndex >= 0 &&
      !el.matches(":disabled") &&
      // jsdom has no checkVisibility.
      (el.checkVisibility?.({ visibilityProperty: true }) ?? true),
  );
}

function initialFocus(dialog: HTMLElement): HTMLElement | undefined {
  const active = document.activeElement;
  if (active instanceof HTMLElement && dialog.contains(active)) return active;
  const stops = tabStops(dialog);
  return (
    stops.find((el) => el.matches('input[type="email"]')) ??
    stops.find((el) => el.matches(FIELD_SELECTOR)) ??
    stops.find((el) => el.matches('button[type="submit"]')) ??
    stops[0]
  );
}

function handleEscape(event: KeyboardEvent, { dialogRef, onCloseRef }: OpenDialog) {
  // Set by a field or list that used Escape itself.
  if (event.defaultPrevented) return;
  // The menu closes itself on this same press.
  const openMenu = dialogRef.current?.querySelector(
    '[aria-haspopup="menu"][aria-expanded="true"]',
  );
  if (openMenu) return;
  onCloseRef.current();
}

function handleTab(event: KeyboardEvent, { dialogRef }: OpenDialog) {
  if (!dialogRef.current) return;
  const stops = tabStops(dialogRef.current);
  if (stops.length === 0) {
    event.preventDefault();
    return;
  }
  const active = document.activeElement;
  const first = stops[0];
  const last = stops[stops.length - 1];
  const inside = dialogRef.current.parentElement?.contains(active);
  if (inside && active !== (event.shiftKey ? first : last)) return;
  event.preventDefault();
  (event.shiftKey ? last : first).focus();
}

function handleKeyDown(event: KeyboardEvent) {
  const top = openDialogs[openDialogs.length - 1];
  if (!top) return;
  if (event.key === "Escape") handleEscape(event, top);
  if (event.key === "Tab") handleTab(event, top);
}

let lastInteractedFocusable: HTMLElement | null = null;
let interactionTrackingBound = false;

function closestFocusable(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const match = target.closest(FOCUSABLE_SELECTOR);
  return match instanceof HTMLElement ? match : null;
}

/** Menu items unmount on select; restore to the control that opened the menu. */
function menuTriggerFor(item: HTMLElement): HTMLElement | null {
  if (item.getAttribute("role") !== "menuitem") return null;
  const menu = item.closest("[role='menu']");
  const menuId = menu?.getAttribute("id");
  if (menuId) {
    const trigger = document.querySelector(
      `[aria-controls="${CSS.escape(menuId)}"]`,
    );
    if (trigger instanceof HTMLElement) return trigger;
  }
  const expanded = document.querySelector(
    '[aria-haspopup="menu"][aria-expanded="true"]',
  );
  return expanded instanceof HTMLElement ? expanded : null;
}

function stableFocusableFrom(target: EventTarget | null): HTMLElement | null {
  const focusable = closestFocusable(target);
  if (!focusable) return null;
  return menuTriggerFor(focusable) ?? focusable;
}

function isRestorable(
  node: HTMLElement | null,
  dialog: HTMLElement | null,
): node is HTMLElement {
  if (!node?.isConnected) return false;
  if (node === document.body || node === document.documentElement) return false;
  if (dialog?.contains(node)) return false;
  return true;
}

/** `autoFocus` moves focus before the dialog is listed, and is no trigger. */
function isInOpeningDialog(el: HTMLElement): boolean {
  const dialog = el.closest('[role="dialog"]');
  return (
    dialog != null &&
    !openDialogs.some(({ dialogRef }) => dialogRef.current === dialog)
  );
}

function retainLastInteracted(): void {
  if (interactionTrackingBound || typeof document === "undefined") return;
  interactionTrackingBound = true;
  const save = (event: Event) => {
    const el = stableFocusableFrom(event.target);
    if (!el || isInOpeningDialog(el)) return;
    lastInteractedFocusable = el;
  };
  document.addEventListener("pointerdown", save, true);
  document.addEventListener("focusin", save);
}

retainLastInteracted();

function snapshotTrigger(dialog: HTMLElement | null): HTMLElement | null {
  if (lastInteractedFocusable && !lastInteractedFocusable.isConnected) {
    lastInteractedFocusable = null;
  }
  const active =
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  const fromActive = isRestorable(active, dialog)
    ? (menuTriggerFor(active) ?? active)
    : null;
  // A click in Safari focuses not the button but the focusable box around it.
  const onlyAround =
    fromActive !== lastInteractedFocusable &&
    fromActive?.contains(lastInteractedFocusable);
  if (fromActive && !onlyAround && isRestorable(fromActive, dialog)) {
    return fromActive;
  }
  if (isRestorable(lastInteractedFocusable, dialog)) {
    return lastInteractedFocusable;
  }
  return null;
}

function restoreFocus(node: HTMLElement | null): void {
  if (!node?.isConnected) return;
  node.focus();
}

/**
 * Escape-to-close, body scroll lock, focus move-in, tab trap, and restore
 * focus to the control that opened a dialog. With one dialog over another,
 * the keys go to the top one alone.
 */
export function useCreateModalA11y(
  isOpen: boolean,
  onClose: () => void,
  dialogRef: RefObject<HTMLDivElement | null>,
): void {
  const onCloseRef = useRef(onClose);

  useLayoutEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useLayoutEffect(() => {
    if (!isOpen) return;

    const entry: OpenDialog = {
      dialogRef,
      onCloseRef,
      trigger: snapshotTrigger(dialogRef.current),
    };
    if (openDialogs.length === 0) {
      document.body.style.overflow = "hidden";
      document.addEventListener("keydown", handleKeyDown);
    }
    openDialogs.push(entry);

    if (dialogRef.current) {
      const firstElement = initialFocus(dialogRef.current);
      if (firstElement) {
        firstElement.focus();
      } else {
        dialogRef.current.setAttribute("tabindex", "-1");
        dialogRef.current.focus();
      }
    }

    return () => {
      const index = openDialogs.indexOf(entry);
      openDialogs.splice(index, 1);
      const above = openDialogs[index];
      if (above) {
        // Its own trigger may leave the page along with this dialog.
        above.trigger = entry.trigger;
        return;
      }
      if (openDialogs.length === 0) {
        document.body.style.overflow = "";
        document.removeEventListener("keydown", handleKeyDown);
      }
      restoreFocus(entry.trigger);
    };
  }, [dialogRef, isOpen]);
}

function focusHeading(dialog: HTMLElement): void {
  const heading = dialog.querySelector<HTMLElement>("h1, h2") ?? dialog;
  heading.setAttribute("tabindex", "-1");
  heading.focus();
}

/**
 * Focus for a dialog that opens one part of itself (`onHeaderBack`): into the
 * part when it opens, and back to the control that opened it.
 */
export function useHeaderBackFocus(
  isOpen: boolean,
  hasBack: boolean,
  dialogRef: RefObject<HTMLDivElement | null>,
): void {
  const openerIdRef = useRef("");
  const shownRef = useRef<boolean | null>(null);

  // Read in the cleanup, which runs before `autoFocus` in the part moves focus
  // and replaces the last control used.
  useLayoutEffect(() => {
    if (!isOpen || hasBack) return;
    return () => {
      openerIdRef.current = lastInteractedFocusable?.id ?? "";
    };
  }, [isOpen, hasBack]);

  useLayoutEffect(() => {
    const before = shownRef.current;
    shownRef.current = isOpen ? hasBack : null;
    const dialog = dialogRef.current;
    if (!isOpen || !dialog || before === null || before === hasBack) return;

    if (hasBack) {
      const active = document.activeElement;
      if (active?.matches(FIELD_SELECTOR) && dialog.contains(active)) return;
      focusHeading(dialog);
      return;
    }
    const opener = document.getElementById(openerIdRef.current);
    if (opener && dialog.contains(opener)) opener.focus();
    else focusHeading(dialog);
  }, [dialogRef, hasBack, isOpen]);
}
