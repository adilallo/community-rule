"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { requestMagicLink } from "../../../../lib/create/api";

/** The server sends no second link to the address sooner. */
const OFFER_AFTER_MS = 30_000;

export type SaveLinkPhase =
  | "sent"
  | "offer"
  | "sending"
  | "sentAgain"
  | "stillNothing"
  | "failed";

export interface SaveLinkMessage {
  email: string;
  phase: SaveLinkPhase;
  /** How long until the next phase, when the server set the wait. */
  waitMs?: number;
}

type SendResult = Awaited<ReturnType<typeof requestMagicLink>>;

const PHASE_AFTER_WAIT: Partial<Record<SaveLinkPhase, SaveLinkPhase>> = {
  sent: "offer",
  sentAgain: "stillNothing",
};

/**
 * The message on the community card about the link that was emailed.
 *
 * @param options.onCard - True on the card and on a step opened from it. The
 * message is gone once the person moves on.
 * @returns `message` to show, `start` after the first email, `sendAgain` for
 * its link and `close`.
 */
export function useSaveLinkMessage({
  onCard,
  send,
}: {
  onCard: boolean;
  send: (_email: string) => Promise<SendResult>;
}): {
  message: SaveLinkMessage | null;
  start: (_email: string) => void;
  sendAgain: () => void;
  close: () => void;
} {
  const [message, setMessage] = useState<SaveLinkMessage | null>(null);
  const sendingRef = useRef(false);
  /** A send that answers after the message was closed must not bring it back. */
  const runRef = useRef(0);

  const start = useCallback((email: string) => {
    runRef.current += 1;
    setMessage({ email, phase: "sent" });
  }, []);

  const close = useCallback(() => {
    runRef.current += 1;
    setMessage(null);
  }, []);

  useEffect(() => {
    if (!onCard) return undefined;
    return close;
  }, [onCard, close]);

  const phase = message?.phase;
  const waitMs = message?.waitMs ?? OFFER_AFTER_MS;
  useEffect(() => {
    const next = phase && PHASE_AFTER_WAIT[phase];
    if (!next) return undefined;
    const timer = setTimeout(
      () => setMessage((shown) => shown && { email: shown.email, phase: next }),
      waitMs,
    );
    return () => clearTimeout(timer);
  }, [phase, waitMs]);

  const sendAgain = async () => {
    if (!message || sendingRef.current) return;
    const { email } = message;
    const run = runRef.current;
    const show = (next: Omit<SaveLinkMessage, "email">) => {
      if (runRef.current === run) setMessage({ email, ...next });
    };
    sendingRef.current = true;
    show({ phase: "sending" });
    try {
      const result = await send(email);
      if (result.ok === false) {
        show(
          result.retryAfterMs
            ? // Too soon, not failed. The earlier email's link still works.
              { phase: "sent", waitMs: result.retryAfterMs }
            : { phase: "failed" },
        );
        return;
      }
      show({ phase: "sentAgain" });
    } catch {
      show({ phase: "failed" });
    } finally {
      sendingRef.current = false;
    }
  };

  return { message, start, sendAgain: () => void sendAgain(), close };
}
