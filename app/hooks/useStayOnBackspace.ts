import { useEffect } from "react";

/**
 * Keep Backspace from leaving the page while a form is being sent. In a field
 * that cannot be edited, or on a button, WebKit takes the key as "go back" and
 * the reader's answers are lost.
 *
 * @param active True while the form is being sent.
 *
 * @example
 * useStayOnBackspace(submitting);
 */
export function useStayOnBackspace(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const { target } = event;
      if (
        event.key === "Backspace" &&
        !(target instanceof Element && target.matches(":read-write"))
      ) {
        event.preventDefault();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [active]);
}
