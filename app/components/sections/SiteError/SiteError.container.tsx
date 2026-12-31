"use client";

import { memo } from "react";
import { useTranslation } from "../../../contexts/MessagesContext";
import SiteErrorView from "./SiteError.view";
import type { SiteErrorProps } from "./SiteError.types";

/** No Figma frame. Built from `Modal / Alert` and `Button`. */
const SiteErrorContainer = memo<SiteErrorProps>(({ onRetry }) => {
  const t = useTranslation();
  return (
    <SiteErrorView
      message={t("pages.login.errors.generic")}
      retryLabel={t("modals.share.retry")}
      homeLabel={t("pages.notFoundPage.goHomeCta")}
      onRetry={onRetry}
    />
  );
});

SiteErrorContainer.displayName = "SiteError";

export default SiteErrorContainer;
