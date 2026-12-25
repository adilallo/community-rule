import { useCallback, useEffect, useState } from "react";

/** The servers send one link to an address in this time and refuse the rest. */
const RESEND_WAIT_MS = 60_000;

/**
 * Keep "Send a new link" off for the minute in which a server would refuse it.
 *
 * @returns `waiting` while the minute runs, and `startWait` to call when a link
 * has been sent.
 *
 * @example
 * const { waiting, startWait } = useResendWait();
 * if ((await send()).ok) startWait();
 */
export function useResendWait(): { waiting: boolean; startWait: () => void } {
  const [startedAt, setStartedAt] = useState<number | null>(null);

  useEffect(() => {
    if (startedAt === null) return undefined;
    const timer = setTimeout(() => setStartedAt(null), RESEND_WAIT_MS);
    return () => clearTimeout(timer);
  }, [startedAt]);

  const startWait = useCallback(() => setStartedAt(Date.now()), []);

  return { waiting: startedAt !== null, startWait };
}
