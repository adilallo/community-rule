"use client";

import SiteError from "../../components/sections/SiteError";

/** Inside a layout that keeps the header on the page. */
export default function GroupError({
  unstable_retry,
}: {
  unstable_retry: () => void;
}) {
  return <SiteError onRetry={unstable_retry} />;
}
