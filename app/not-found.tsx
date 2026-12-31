import type { Metadata } from "next";
import { NOT_FOUND_METADATA } from "../lib/siteMetadata";
import marketingMessages from "../messages/en/marketing";
import NotFoundPage from "./_components/NotFoundPage";
import SkipToContent from "./components/navigation/SkipToContent";
import { AuthModalProvider } from "./contexts/AuthModalContext";
import { MessagesProvider } from "./contexts/MessagesContext";

export const metadata: Metadata = NOT_FOUND_METADATA;

/**
 * An address that matches no page. It renders outside the group layouts, so it
 * brings its own header; each group has its own `not-found` without one.
 */
export default function NotFound() {
  return (
    <MessagesProvider messages={marketingMessages}>
      <AuthModalProvider>
        <SkipToContent />
        <NotFoundPage />
      </AuthModalProvider>
    </MessagesProvider>
  );
}
