"use client";

import dynamic from "next/dynamic";

const ErrorPage = dynamic(() => import("../_components/ErrorPage"), {
  ssr: false,
});

/** `/profile` has its own, inside the header and footer it already has. */
export default function AppError({
  unstable_retry,
}: {
  unstable_retry: () => void;
}) {
  return <ErrorPage onRetry={unstable_retry} />;
}
