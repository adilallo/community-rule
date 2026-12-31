"use client";

import marketingMessages from "../../messages/en/marketing";
import SkipToContent from "../components/navigation/SkipToContent";
import type { SiteErrorProps } from "../components/sections/SiteError";
import { AuthModalProvider } from "../contexts/AuthModalContext";
import { MessagesProvider } from "../contexts/MessagesContext";
import ErrorPage from "./ErrorPage";

/** `ErrorPage` with what a group layout would have given it. */
export default function RootErrorPage({ onRetry }: SiteErrorProps) {
  return (
    <MessagesProvider messages={marketingMessages}>
      <AuthModalProvider>
        <SkipToContent />
        <ErrorPage onRetry={onRetry} />
      </AuthModalProvider>
    </MessagesProvider>
  );
}
