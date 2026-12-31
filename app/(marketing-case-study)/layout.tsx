import type { ReactNode } from "react";
import SkipToContent from "../components/navigation/SkipToContent";
import { MessagesProvider } from "../contexts/MessagesContext";
import { AuthModalProvider } from "../contexts/AuthModalContext";
import marketingMessages from "../../messages/en/marketing";

/** Full-viewport case-study surfaces (completed rule demos) — no marketing footer. Each brings its own `<main>`. */
export default function MarketingCaseStudyLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <MessagesProvider messages={marketingMessages}>
      <AuthModalProvider>
        <SkipToContent />
        {children}
      </AuthModalProvider>
    </MessagesProvider>
  );
}
