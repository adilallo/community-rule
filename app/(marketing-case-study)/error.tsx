"use client";

import dynamic from "next/dynamic";

const ErrorPage = dynamic(() => import("../_components/ErrorPage"), {
  ssr: false,
});

/** This group has no header or footer of its own. */
export default function CaseStudyError({
  unstable_retry,
}: {
  unstable_retry: () => void;
}) {
  return <ErrorPage onRetry={unstable_retry} />;
}
