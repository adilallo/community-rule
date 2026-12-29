"use client";

import { useEffect, useRef } from "react";
import { useMessages } from "../../../contexts/MessagesContext";
import { CreateFlowToast } from "../context/CreateFlowToastContext";
import type { SaveLinkMessage } from "../hooks/useSaveLinkMessage";

const FILL = /\{(email|link)\}/;

interface CreateFlowSaveLinkAlertProps {
  message: SaveLinkMessage;
  onSendAgain: () => void;
  onClose: () => void;
}

/**
 * One alert through every state, so a screen reader hears each new line and, from
 * 640 up, the card above it stays put. A phone has no room for an empty line.
 *
 * Figma: "Send again" (28816:551225)
 */
export function CreateFlowSaveLinkAlert({
  message: { email, phase },
  onSendAgain,
  onClose,
}: CreateFlowSaveLinkAlertProps) {
  const copy = useMessages().create.community.communitySave.message;
  const rootRef = useRef<HTMLDivElement>(null);

  const failed = phase === "failed";
  const linkText = failed ? copy.failedLink : copy.offerLink;

  const plain = (template: string, link = "") =>
    template
      .split(FILL)
      .map((part, index) =>
        index % 2 === 0 ? part : part === "link" ? link : email,
      )
      .join("");

  /** Drawn unseen behind the line, so the tallest one sets the height. */
  const allLines = [
    plain(copy.sent),
    plain(copy.offer, copy.offerLink),
    plain(copy.sending),
    plain(copy.sentAgain),
    plain(copy.stillNothing),
    plain(copy.failed, copy.failedLink),
  ];

  // The pressed link is gone, and focus with it.
  useEffect(() => {
    if (phase !== "sending") return;
    rootRef.current?.querySelector("button")?.focus();
  }, [phase]);

  return (
    <div ref={rootRef}>
      <CreateFlowToast
        staysUntilClosed
        comesBack
        status={failed ? "danger" : "default"}
        leadingIconName={failed ? undefined : "mail"}
        title={
          failed
            ? copy.failedTitle
            : phase === "sentAgain"
              ? copy.sentAgainTitle
              : copy.checkTitle
        }
        description={
          <span className="grid [overflow-wrap:anywhere] *:col-start-1 *:row-start-1 *:min-w-0">
            <span>
              {copy[phase].split(FILL).map((part, index) =>
                index % 2 === 0 ? (
                  part
                ) : part === "link" ? (
                  <button
                    key={part}
                    type="button"
                    onClick={onSendAgain}
                    className={`relative cursor-pointer rounded-[var(--radius-100)] underline underline-offset-[3px] outline-none before:absolute before:-inset-3 ${
                      failed
                        ? "focus-visible:shadow-[var(--shadow-focus-invert)]"
                        : "focus-visible:shadow-[var(--shadow-focus-default)]"
                    }`}
                  >
                    {linkText}
                  </button>
                ) : (
                  email
                ),
              )}
            </span>
            {allLines.map((text) => (
              <span
                key={text}
                aria-hidden
                data-line={text}
                className="invisible before:content-[attr(data-line)] max-md:hidden"
              />
            ))}
          </span>
        }
        onClose={onClose}
      />
    </div>
  );
}
