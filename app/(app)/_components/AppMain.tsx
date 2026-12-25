import type { ReactNode } from "react";
import { MAIN_CONTENT_ID } from "../../../lib/mainContent";

/** The one `<main>` of an `(app)` page outside the create flow. */
export function AppMain({ children }: { children: ReactNode }) {
  return (
    <main id={MAIN_CONTENT_ID} tabIndex={-1} className="flex-1 outline-none">
      {children}
    </main>
  );
}
