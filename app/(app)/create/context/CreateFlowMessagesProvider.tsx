"use client";

import type { ReactNode } from "react";
import createFlowMessages from "../../../../messages/en/createFlow";
import type messages from "../../../../messages/en/index";
import { MessagesProvider } from "../../../contexts/MessagesContext";

/**
 * Takes the words from the scripts. Handed over by a layout on the server, all
 * of them would be written into every page.
 */
export function CreateFlowMessagesProvider({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <MessagesProvider
      messages={createFlowMessages as unknown as typeof messages}
    >
      {children}
    </MessagesProvider>
  );
}
