import type { Metadata } from "next";
import { Suspense } from "react";
import messages from "../messages/en/index";
import { NO_INDEX_ROBOTS, routeMetadata } from "../lib/siteMetadata";
import { MAIN_CONTENT_ID } from "../lib/mainContent";
import { isPrivacyPolicyEnabled } from "../lib/privacyPolicyEnabled";
import marketingMessages from "../messages/en/marketing";
import ConditionalNavigation from "./components/navigation/ConditionalNavigation";
import SkipToContent from "./components/navigation/SkipToContent";
import NotFoundSection from "./components/sections/NotFoundSection";
import { AuthModalProvider } from "./contexts/AuthModalContext";
import { MessagesProvider } from "./contexts/MessagesContext";

export const metadata: Metadata = routeMetadata("/404", {
  title: messages.metadata.notFound.title,
  description: messages.metadata.notFound.description,
  robots: NO_INDEX_ROBOTS,
});

/**
 * An address that matches no page. It renders outside the group layouts, so it
 * brings its own header; each group has its own `not-found` without one.
 */
export default function NotFound() {
  return (
    <MessagesProvider messages={marketingMessages}>
      <AuthModalProvider privacyEnabled={isPrivacyPolicyEnabled()}>
        <SkipToContent />
        <Suspense fallback={null}>
          <ConditionalNavigation />
        </Suspense>
        <main
          id={MAIN_CONTENT_ID}
          tabIndex={-1}
          className="flex flex-1 flex-col outline-none"
          aria-labelledby="not-found-heading"
        >
          <NotFoundSection />
        </main>
      </AuthModalProvider>
    </MessagesProvider>
  );
}
