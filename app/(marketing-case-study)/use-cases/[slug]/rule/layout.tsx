import type { ReactNode } from "react";
import { MAIN_CONTENT_ID } from "../../../../../lib/mainContent";

/** One window high where there is room. Page not found, above this, scrolls. */
export default function CaseStudyRuleLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <main
      id={MAIN_CONTENT_ID}
      tabIndex={-1}
      className="flex min-h-dvh flex-col outline-none tall:h-dvh tall:min-h-0 tall:overflow-hidden"
    >
      {children}
    </main>
  );
}
