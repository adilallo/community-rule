import { useEffect, useRef, type RefObject } from "react";

/**
 * Tells an answer from the server that its page is gone, so it opens nothing
 * over the next one. The browser's Back leaves without closing a dialog.
 *
 * @returns A ref that is true once the component has left the page.
 *
 * @example
 * const hasLeftRef = useHasLeft();
 * const result = await copyRule(name);
 * if (hasLeftRef.current) return;
 */
export function useHasLeft(): RefObject<boolean> {
  const hasLeftRef = useRef(false);

  useEffect(() => {
    // Strict Mode cleans up once while the component stays.
    hasLeftRef.current = false;
    return () => {
      hasLeftRef.current = true;
    };
  }, []);

  return hasLeftRef;
}
