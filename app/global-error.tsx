"use client";

import type { CSSProperties } from "react";
import SiteError from "./components/sections/SiteError";
import { MessagesProvider } from "./contexts/MessagesContext";
import { MAIN_CONTENT_ID } from "../lib/mainContent";
import errorMessages from "../messages/en/error";
import "./globals.css";

/**
 * Reached when the root layout itself fails. It replaces that layout, so it
 * brings its own document. The web fonts are left out: declaring them again
 * would load them a second time on every route. `--font-inter` still needs a
 * value, or every font rule that reads it is dropped and the text turns serif.
 */
export default function GlobalError({
  unstable_retry,
}: {
  unstable_retry: () => void;
}) {
  return (
    <html
      lang="en"
      className="font-sans"
      style={{ "--font-inter": "system-ui" } as CSSProperties}
    >
      <body>
        <MessagesProvider messages={errorMessages}>
          <main id={MAIN_CONTENT_ID} tabIndex={-1} className="outline-none">
            <SiteError onRetry={unstable_retry} />
          </main>
        </MessagesProvider>
      </body>
    </html>
  );
}
