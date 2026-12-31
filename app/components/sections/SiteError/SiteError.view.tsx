"use client";

import { memo } from "react";
import Button from "../../buttons/Button";
import Alert from "../../modals/Alert";
import type { SiteErrorViewProps } from "./SiteError.types";

function SiteErrorView({
  message,
  retryLabel,
  homeLabel,
  onRetry,
}: SiteErrorViewProps) {
  return (
    <>
      {/* The page's own title is lost when its metadata fails, which leaves the tab unnamed. */}
      <title>{message}</title>
      <div className="page-container flex flex-col items-start gap-[var(--space-600)] py-[var(--space-1200)]">
        <h1 className="sr-only">{message}</h1>
        <Alert
          type="banner"
          status="danger"
          title={message}
          hasBodyText={false}
          className="w-full"
        />
        <div className="flex flex-wrap gap-[var(--space-400)]">
          <Button size="large" onClick={onRetry}>
            {retryLabel}
          </Button>
          <Button size="large" buttonType="outline" href="/">
            {homeLabel}
          </Button>
        </div>
      </div>
    </>
  );
}

SiteErrorView.displayName = "SiteErrorView";

export default memo(SiteErrorView);
