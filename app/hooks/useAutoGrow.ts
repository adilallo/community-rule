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
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, [ref, value]);
}
