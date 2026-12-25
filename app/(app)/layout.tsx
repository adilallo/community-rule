import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import ConditionalNavigation from "../components/navigation/ConditionalNavigation";
import SkipToContent from "../components/navigation/SkipToContent";
import { MessagesProvider } from "../contexts/MessagesContext";
import { AuthModalProvider } from "../contexts/AuthModalContext";
import messages from "../../messages/en/index";
import { isPrivacyPolicyEnabled } from "../../lib/privacyPolicyEnabled";
import { NO_INDEX_ROBOTS } from "../../lib/siteMetadata";

export const metadata: Metadata = {
  robots: NO_INDEX_ROBOTS,
};

export const dynamic = "force-dynamic";

// Session chrome reads `cr_session`. Without cacheComponents, this layout
// must be dynamic so the header matches the request. Suspense around
// ConditionalNavigation is still valid if a parent is static.
//
// Signed-in product surfaces (`/create/*`, `/login`) run without the marketing
// footer. `/profile` adds it via `profile/layout.tsx`. Per-route chrome (e.g.
// CreateFlow) is composed in nested layouts, and so is `<main>`: the wizard's
// header and footer have to stay outside it.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <MessagesProvider messages={messages}>
      <AuthModalProvider privacyEnabled={isPrivacyPolicyEnabled()}>
        <SkipToContent />
        <Suspense fallback={null}>
          <ConditionalNavigation />
        </Suspense>
        {children}
      </AuthModalProvider>
    </MessagesProvider>
  );
}
