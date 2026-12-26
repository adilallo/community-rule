import { useCallback, useEffect, useRef } from "react";
import { afterMotion, type MotionTime } from "../../lib/motion";

/**
 * The one way to wait for a motion. A later call replaces the earlier one and
 * unmounting cancels it, so use the hook once per thing that waits.
 *
 * @returns `(time, callback)`: runs `callback` after that motion time, or at
 * once with reduced motion. It returns a cancel, which an effect can return.
 *
 * @example
 * const afterMotion = useAfterMotion();
 * const pick = (id: string) => {
 *   setPicked(id);
 *   afterMotion("wait", () => setShowResult(true));
 * };
 */
export function useAfterMotion(): (
  _time: MotionTime,
  _callback: () => void,
) => () => void {
  const cancelRef = useRef<() => void>(() => {});

  useEffect(() => () => cancelRef.current(), []);

  return useCallback((time, callback) => {
    cancelRef.current();
    cancelRef.current = afterMotion(time, callback);
    return cancelRef.current;
  }, []);
}
