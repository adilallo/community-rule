"use client";

import Alert from "../../../components/modals/Alert";
import { useTranslation } from "../../../contexts/MessagesContext";

/** Reached when a named admin's visit cannot be logged, so the Rule stays closed. */
export default function RuleDetailError() {
  const t = useTranslation("pages.login");
  return (
    <>
      {/* The page's own title is lost when its metadata fails, which leaves the tab unnamed. */}
      <title>{t("errors.serverError")}</title>
      <div className="page-container py-[var(--space-1200)]">
        <Alert
          type="banner"
          status="danger"
          title={t("errors.serverError")}
          hasBodyText={false}
        />
      </div>
    </>
  );
}
