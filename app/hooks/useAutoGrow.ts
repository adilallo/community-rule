import { useLayoutEffect, type RefObject } from "react";

/**
 * Grows a textarea with its text where `field-sizing: content` is missing
 * (Firefox, older Safari). CSS min and max heights still apply.
 *
 * @param ref - The textarea
 * @param value - Its current text; the height is measured again on change
 *
 * @example
 * ```tsx
 * const ref = useRef<HTMLTextAreaElement>(null);
 * useAutoGrow(ref, value);
 * ```
 */
export function useAutoGrow(
  ref: RefObject<HTMLTextAreaElement | null>,
  value: string | undefined,
): void {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof CSS === "undefined" || !CSS.supports) return;
    if (CSS.supports("field-sizing", "content")) return;
    // The column keeps its height while the field is measured, or a dialog
    // around a long text would scroll back to its top at every letter.
    const column = el.parentElement;
    if (column) column.style.minHeight = `${column.offsetHeight}px`;
    el.style.flexGrow = "0";
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
    el.style.flexGrow = "";
    if (column) column.style.minHeight = "";
  }, [ref, value]);
}
