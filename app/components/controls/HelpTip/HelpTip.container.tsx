"use client";

import {
  memo,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import { HelpTipView } from "./HelpTip.view";
import type { HelpTipProps } from "./HelpTip.types";

const TIP_WIDTH = 280;
const TIP_GAP = 10;
const DIALOG_MARGIN = 12;

/** What opened the tip. Each one closes in its own way. */
type OpenedBy = "hover" | "focus" | "press";

function placeTip(button: HTMLElement, tip: HTMLElement) {
  const icon = button.getBoundingClientRect();
  const dialog = button.closest('[role="dialog"]')?.getBoundingClientRect();
  const left = Math.max(dialog?.left ?? 0, 0) + DIALOG_MARGIN;
  const right =
    Math.min(dialog?.right ?? Infinity, document.documentElement.clientWidth) -
    DIALOG_MARGIN;
  const width = Math.min(TIP_WIDTH, right - left);
  tip.style.width = `${width}px`;

  const centered = icon.left + icon.width / 2 - width / 2;
  tip.style.left = `${Math.max(left, Math.min(centered, right - width))}px`;

  const { height } = tip.getBoundingClientRect();
  const below = window.innerHeight - icon.bottom - TIP_GAP;
  const above = icon.top - TIP_GAP;
  const opensAbove = height > below && above > below;
  tip.style.top = `${opensAbove ? above - height : icon.bottom + TIP_GAP}px`;
}

/**
 * Figma: "Overlay / Help Tip" (27214:564184). An information icon after the
 * last word of a label, and the short tip it opens.
 */
const HelpTipContainer = memo<HelpTipProps>(
  ({ children, name, tip, className = "" }) => {
    const t = useTranslation("controlsChrome");
    const tipId = useId();
    const [openedBy, setOpenedBy] = useState<OpenedBy | null>(null);
    const open = openedBy !== null;
    const anchorRef = useRef<HTMLSpanElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const tipRef = useRef<HTMLSpanElement>(null);
    const pressing = useRef(false);

    useLayoutEffect(() => {
      const button = buttonRef.current;
      const tipElement = tipRef.current;
      if (!open || !button || !tipElement) return;
      // The top layer keeps a scrolling dialog from cutting the tip. A browser
      // without popovers still shows it, fixed in place.
      tipElement.showPopover?.();
      const place = () => placeTip(button, tipElement);
      place();
      window.addEventListener("resize", place);
      window.addEventListener("scroll", place, true);
      return () => {
        window.removeEventListener("resize", place);
        window.removeEventListener("scroll", place, true);
        tipElement.hidePopover?.();
      };
    }, [open, tip]);

    useEffect(() => {
      if (!open) return;
      const close = () => setOpenedBy(null);
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key !== "Escape") return;
        // Dialogs listen on the document too, and this key is spent here.
        event.stopImmediatePropagation();
        event.preventDefault();
        close();
      };
      const onPointerDown = (event: PointerEvent) => {
        if (!anchorRef.current?.contains(event.target as Node)) close();
      };
      window.addEventListener("keydown", onKeyDown, true);
      document.addEventListener("pointerdown", onPointerDown, true);
      return () => {
        window.removeEventListener("keydown", onKeyDown, true);
        document.removeEventListener("pointerdown", onPointerDown, true);
      };
    }, [open]);

    return (
      <HelpTipView
        tip={tip}
        tipId={tipId}
        open={open}
        buttonLabel={t("aboutField").replace("{name}", () => name)}
        className={className}
        anchorRef={anchorRef}
        buttonRef={buttonRef}
        tipRef={tipRef}
        onPointerEnter={(event) => {
          // A touch also "enters". Its tip belongs to the press that follows.
          if (event.pointerType === "touch") return;
          setOpenedBy((current) => current ?? "hover");
        }}
        onPointerLeave={() =>
          setOpenedBy((current) => (current === "hover" ? null : current))
        }
        onPointerDown={() => {
          pressing.current = true;
        }}
        onFocus={() => {
          if (!pressing.current) setOpenedBy((current) => current ?? "focus");
          pressing.current = false;
        }}
        onBlur={(event) => {
          // A press inside the tip also blurs the icon, with nowhere to go.
          setOpenedBy((current) =>
            current === "focus" || event.relatedTarget ? null : current,
          );
        }}
        onClick={() => {
          pressing.current = false;
          setOpenedBy((current) => (current === "press" ? null : "press"));
        }}
      >
        {children}
      </HelpTipView>
    );
  },
);

HelpTipContainer.displayName = "HelpTip";

export default HelpTipContainer;
