import type { Metadata } from "next";
import type { ReactNode } from "react";
import ConditionalNavigation from "../components/navigation/ConditionalNavigation";
import SkipToContent from "../components/navigation/SkipToContent";
import { MessagesProvider } from "../contexts/MessagesContext";
import { AuthModalProvider } from "../contexts/AuthModalContext";
import appMessages from "../../messages/en/app";
import { NO_INDEX_ROBOTS } from "../../lib/siteMetadata";

export const metadata: Metadata = {
  robots: NO_INDEX_ROBOTS,
};

export const dynamic = "force-dynamic";

// Session chrome reads `cr_session`. Without cacheComponents, this layout
// must be dynamic so the header matches the request. Not behind Suspense: the
// page would be painted first and then pushed down by the header.
//
// Signed-in product surfaces (`/create/*`, `/login`) run without the marketing
// footer. `/profile` adds it via `profile/layout.tsx`. Per-route chrome (e.g.
// CreateFlow) is composed in nested layouts, and so is `<main>`: the wizard's
// header and footer have to stay outside it.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <MessagesProvider messages={appMessages}>
      <AuthModalProvider>
        <SkipToContent />
        <ConditionalNavigation />
        {children}
      </AuthModalProvider>
    </MessagesProvider>
  );
}
