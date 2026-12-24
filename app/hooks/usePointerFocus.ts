import { useCallback, useState } from "react";

/**
 * Tells pointer focus from keyboard focus on a text field. Browsers match
 * `:focus-visible` on text fields for both, so CSS alone cannot draw the
 * active edge for a click and the focus ring for Tab.
 *
 * @returns `isPointerFocused`, plus `onMouseDown` and `onBlur` for the field
 *
 * @example
 * ```tsx
 * const { isPointerFocused, onMouseDown, onBlur } = usePointerFocus();
 * <input data-active={isPointerFocused || undefined} onMouseDown={onMouseDown} onBlur={onBlur} />
 * ```
 */
export function usePointerFocus() {
  const [isPointerFocused, setIsPointerFocused] = useState(false);
  const onMouseDown = useCallback(() => setIsPointerFocused(true), []);
  const onBlur = useCallback(() => setIsPointerFocused(false), []);
  return { isPointerFocused, onMouseDown, onBlur };
}
