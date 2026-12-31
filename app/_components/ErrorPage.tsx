"use client";

import { MAIN_CONTENT_ID } from "../../lib/mainContent";
import Footer from "../components/navigation/Footer";
import TopWithPathname from "../components/navigation/Top/TopWithPathname";
import SiteError from "../components/sections/SiteError";
import type { SiteErrorProps } from "../components/sections/SiteError";

/**
 * The error page with its own header, `<main>` and footer, where no layout
 * above draws them. Load it with `dynamic`: Next sends an `error.tsx` along
 * with every page it covers.
 */
export default function ErrorPage({ onRetry }: SiteErrorProps) {
  const { origin } = window.location;
  return (
    <>
      <TopWithPathname siteOrigin={origin} />
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="flex-1 outline-none">
        <SiteError onRetry={onRetry} />
      </main>
      <Footer siteOrigin={origin} />
    </>
  );
}
