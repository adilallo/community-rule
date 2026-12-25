import { useCallback, useEffect, useState, useTransition } from "react";

/**
 * Whether a button's request or page change is still going. Give `working` to
 * the button as `loading`.
 *
 * Catch what can fail inside `action`: an error that gets out replaces the page
 * with the error page. State set at the start of `action` shows only once it is
 * over, so clear old red words before calling `run`.
 *
 * @returns `[working, run]`. `run(action)` does nothing while `working`. It ends
 * when the promise settles, or when the page from `router.push` shows.
 *
 * @example
 * const [working, run] = useWorking();
 * const next = () => run(() => router.push("/create/review"));
 */
export function useWorking(): [
  working: boolean,
  run: (action: () => void | Promise<void>) => void,
] {
  const [pending, startTransition] = useTransition();
  const [cameBack, setCameBack] = useState(false);
  const working = pending && !cameBack;

  // Back can bring the page from the browser's memory, as it was when it left.
  useEffect(() => {
    if (!pending) return;
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setCameBack(true);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [pending]);

  const run = useCallback(
    (action: () => void | Promise<void>) => {
      if (working) return;
      setCameBack(false);
      startTransition(action);
    },
    [working],
  );

  return [working, run];
}
