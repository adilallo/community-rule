import { Suspense, type ReactNode } from "react";
import ConditionalNavigation from "../components/navigation/ConditionalNavigation";
import FooterWithOrigin from "../components/navigation/FooterWithOrigin";
import SkipToContent from "../components/navigation/SkipToContent";
import { MessagesProvider } from "../contexts/MessagesContext";
import { AuthModalProvider } from "../contexts/AuthModalContext";
import { MAIN_CONTENT_ID } from "../../lib/mainContent";
import marketingMessages from "../../messages/en/marketing";
import HashScroll from "./_components/HashScroll";
import PageFade from "./_components/PageFade";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <MessagesProvider messages={marketingMessages}>
      <AuthModalProvider>
        <SkipToContent />
        <HashScroll />
        <PageFade />
        {/* Not behind Suspense: the page would be painted first, without the
            header, and then pushed down by it. */}
        <ConditionalNavigation />
        <main
          id={MAIN_CONTENT_ID}
          tabIndex={-1}
          className="flex-1 outline-none"
        >
          {children}
        </main>
        <Suspense
          fallback={
            <footer className="min-h-[200px] w-full bg-[var(--color-surface-default-primary)]" />
          }
        >
          <FooterWithOrigin />
        </Suspense>
      </AuthModalProvider>
    </MessagesProvider>
  );
}
