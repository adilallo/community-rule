import type { ReactNode } from "react";
import SkipToContent from "../components/navigation/SkipToContent";
import { MessagesProvider } from "../contexts/MessagesContext";
import { AuthModalProvider } from "../contexts/AuthModalContext";
import { MAIN_CONTENT_ID } from "../../lib/mainContent";
import { isPrivacyPolicyEnabled } from "../../lib/privacyPolicyEnabled";
import marketingMessages from "../../messages/en/marketing";

/** Full-viewport case-study surfaces (completed rule demos) — no marketing footer. */
export default function MarketingCaseStudyLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <MessagesProvider messages={marketingMessages}>
      <AuthModalProvider privacyEnabled={isPrivacyPolicyEnabled()}>
        <SkipToContent />
        <main
          id={MAIN_CONTENT_ID}
          tabIndex={-1}
          className="flex min-h-dvh flex-col outline-none tall:h-dvh tall:min-h-0 tall:overflow-hidden"
        >
          {children}
        </main>
      </AuthModalProvider>
    </MessagesProvider>
  );
}
