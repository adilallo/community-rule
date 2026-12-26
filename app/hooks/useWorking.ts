import { useCallback, useEffect, useRef, useState, useTransition } from "react";

/**
 * Whether a button's request or page change is still going. Give `working` to
 * the button as `loading`.
 *
 * A request is not run as a transition: React ends all running transitions
 * together, so a request that failed would wait for a slower one elsewhere on
 * the page. That is why a page change has its own function.
 *
 * @returns `[working, run, openPage]`. `run(action)` lasts until the promise
 * settles. `openPage(change)` lasts until the page from `router.push` shows,
 * and may be called inside `run`; a bare `router.push` there lets the button
 * rest before the new page shows. A second call of either does nothing.
 *
 * @example
 * const [working, run, openPage] = useWorking();
 * const skip = () => openPage(() => router.push("/create/review"));
 * const send = () =>
 *   run(async () => {
 *     if (await save()) openPage(() => router.push("/create/review"));
 *     else setError(notSaved);
 *   });
 */
export function useWorking(): [
  working: boolean,
  run: (_action: () => Promise<void>) => Promise<void>,
  openPage: (_change: () => void) => void,
] {
  const [requesting, setRequesting] = useState(false);
  const [opening, startOpening] = useTransition();
  const [cameBack, setCameBack] = useState(false);
  const lastRunRef = useRef(0);
  const working = (requesting || opening) && !cameBack;

  // Back can bring the page from the browser's memory, as it was when it left.
  useEffect(() => {
    if (!working) return;
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setCameBack(true);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [working]);

  const run = useCallback(
    async (action: () => Promise<void>) => {
      if (working) return;
      const thisRun = ++lastRunRef.current;
      setCameBack(false);
      setRequesting(true);
      try {
        await action();
      } finally {
        if (thisRun === lastRunRef.current) setRequesting(false);
      }
    },
    [working],
  );

  const openPage = useCallback(
    (change: () => void) => {
      if (opening && !cameBack) return;
      setCameBack(false);
      startOpening(change);
    },
    [opening, cameBack],
  );

  return [working, run, openPage];
}
