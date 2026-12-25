"use client";

/**
 * Figma: "The section name opens a menu, choice A" (28771:579938). A section's
 * name as a button that lists every section of the page.
 */
import {
  memo,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import { useClickOutside } from "../../../hooks";
import { goToSection } from "../../../../lib/sectionHeading";
import { SectionMenuView } from "./SectionMenu.view";
import type { SectionMenuProps } from "./SectionMenu.types";

const MENU_GAP = 4;
const EDGE_GAP = 16;
/** Under four rows of room, the menu opens on the roomier side. */
const MIN_MENU_ROOM = 192;

const TAKES_FOCUS =
  "a[href], button, input, select, textarea, [contenteditable='true']";

/** What is left of the window after every scroll area around `element` cuts it. */
function visibleRange(element: HTMLElement): { top: number; bottom: number } {
  let top = 0;
  let bottom = window.innerHeight;
  for (
    let parent = element.parentElement;
    parent && parent !== document.body;
    parent = parent.parentElement
  ) {
    const { overflowY } = getComputedStyle(parent);
    if (overflowY === "visible" || overflowY === "clip") continue;
    const box = parent.getBoundingClientRect();
    top = Math.max(top, box.top);
    bottom = Math.min(bottom, box.bottom);
  }
  return { top, bottom };
}

const SectionMenuContainer = memo<SectionMenuProps>((props) => {
  const { currentId } = props;
  const t = useTranslation("navigation");
  const menuId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [room, setRoom] = useState<{ up: boolean; height: number }>();

  const rows = () =>
    Array.from(
      listRef.current?.querySelectorAll<HTMLElement>("[role=menuitemradio]") ??
        [],
    );

  useLayoutEffect(() => {
    if (!isOpen || !rootRef.current) return;
    const root = rootRef.current.getBoundingClientRect();
    const visible = visibleRange(rootRef.current);
    const below = visible.bottom - root.bottom - MENU_GAP - EDGE_GAP;
    const above = root.top - visible.top - MENU_GAP - EDGE_GAP;
    const needed = Math.min(listRef.current?.scrollHeight ?? 0, MIN_MENU_ROOM);
    const up = below < needed && above > below;
    setRoom({ up, height: Math.max(up ? above : below, 48) });
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const items = rows();
    const checked = items.find(
      (item) => item.getAttribute("aria-checked") === "true",
    );
    (checked ?? items[0])?.focus({ preventScroll: true });
    checked?.scrollIntoView?.({ block: "nearest" });
  }, [isOpen]);

  const pressRefs = useMemo(() => [rootRef], []);
  const handlePressOutside = useCallback(() => {
    setIsOpen(false);
    // The press moves focus after this. A control the person pressed keeps it.
    requestAnimationFrame(() => {
      if (!document.activeElement?.matches(TAKES_FOCUS)) {
        buttonRef.current?.focus({ preventScroll: true });
      }
    });
  }, []);
  useClickOutside(pressRefs, handlePressOutside, isOpen);

  const handleChoose = (id: string) => {
    setIsOpen(false);
    goToSection(id);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!isOpen) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setIsOpen(true);
      }
      return;
    }
    if (event.key === "Escape" || event.key === "Tab") {
      if (event.key === "Escape") event.preventDefault();
      // Before the menu goes, so Tab carries on from the button.
      buttonRef.current?.focus({ preventScroll: true });
      setIsOpen(false);
      return;
    }
    const items = rows();
    const index = items.indexOf(document.activeElement as HTMLElement);
    const next = {
      ArrowDown: (index + 1) % items.length,
      ArrowUp: (index <= 0 ? items.length : index) - 1,
      Home: 0,
      End: items.length - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    items[next]?.focus();
  };

  return (
    <SectionMenuView
      {...props}
      currentId={currentId}
      menuId={menuId}
      menuLabel={t("sections")}
      isOpen={isOpen}
      opensUp={room?.up ?? false}
      menuMaxHeight={room?.height}
      rootRef={rootRef}
      buttonRef={buttonRef}
      listRef={listRef}
      onToggle={() => setIsOpen((open) => !open)}
      onChoose={handleChoose}
      onKeyDown={handleKeyDown}
    />
  );
});

SectionMenuContainer.displayName = "SectionMenu";

export default SectionMenuContainer;
