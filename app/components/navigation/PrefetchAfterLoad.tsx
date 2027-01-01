"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

type NavigatorWithConnection = Navigator & {
  connection?: { saveData?: boolean };
};

/**
 * Fetches one page early, once this page has finished loading, so the fetch
 * never competes with what the visitor is waiting for. Pages of the same route
 * share their scripts and loading screen, so one of them is enough for a whole
 * list of links. Visitors who asked their browser to save data are left alone.
 */
export default function PrefetchAfterLoad({ href }: { href: string }) {
  const router = useRouter();

  useEffect(() => {
    if ((navigator as NavigatorWithConnection).connection?.saveData) return;
    const fetchPage = () => router.prefetch(href);
    if (document.readyState === "complete") {
      fetchPage();
      return;
    }
    window.addEventListener("load", fetchPage, { once: true });
    return () => window.removeEventListener("load", fetchPage);
  }, [href, router]);

  return null;
}
