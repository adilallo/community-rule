"use client";

import { useEffect, useState } from "react";
import Alert from "../../components/modals/Alert";
import { saveLinkSentMessage } from "../../../lib/create/exitMessages";

interface SaveLinkSentMessageProps {
  title: string;
  /** Names the address with `{email}`. */
  description: string;
}

/**
 * Home's message after a guest who gave an email leaves the create flow. The
 * words come in as props: marketing pages do not carry the create flow's own.
 */
export function SaveLinkSentMessage({
  title,
  description,
}: SaveLinkSentMessageProps) {
  const [email, setEmail] = useState<string | null>(null);

  // Strict mode runs this twice, and the second run finds the message taken.
  useEffect(() => {
    const left = saveLinkSentMessage.take();
    if (left) setEmail(left);
  }, []);

  if (!email) return null;

  return (
    <div className="z-10 tall:sticky tall:bottom-0">
      <Alert
        type="toast"
        leadingIconName="mail"
        title={title}
        description={
          <span className="[overflow-wrap:anywhere]">
            {description.replace("{email}", () => email)}
          </span>
        }
        onClose={() => setEmail(null)}
      />
    </div>
  );
}
