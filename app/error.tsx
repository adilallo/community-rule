"use client";

import dynamic from "next/dynamic";

const RootErrorPage = dynamic(() => import("./_components/RootErrorPage"), {
  ssr: false,
});

/** Reached when a group's own layout fails, or a group has no error page. */
export default function RootError({
  unstable_retry,
}: {
  unstable_retry: () => void;
}) {
  return <RootErrorPage onRetry={unstable_retry} />;
}
