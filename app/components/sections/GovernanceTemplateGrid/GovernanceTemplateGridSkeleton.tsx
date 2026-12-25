"use client";

import { useTranslation } from "../../../contexts/MessagesContext";

/**
 * Placeholder grid matching GovernanceTemplateGrid layout (loading state).
 */
export function GovernanceTemplateGridSkeleton({ count }: { count: number }) {
  const t = useTranslation("controlsChrome");

  return (
    <div
      className="grid grid-cols-1 gap-[var(--space-400)] md:grid-cols-2 md:gap-[var(--space-600)]"
      aria-busy
      aria-label={t("governanceTemplateGridLoading")}
    >
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="flex min-h-[160px] animate-pulse flex-col gap-3 rounded-[var(--radius-300)] bg-[var(--color-surface-default-secondary)] p-[var(--space-400)] lg:min-h-[280px] lg:rounded-[var(--radius-500)] lg:p-[var(--space-600)]"
        >
          <div className="size-[62px] rounded-full bg-[var(--color-surface-default-tertiary)] lg:size-[106px]" />
          <div className="h-4 w-[55%] max-w-[280px] rounded bg-[var(--color-surface-default-tertiary)]" />
          <div className="h-3 w-[35%] max-w-[160px] rounded bg-[var(--color-surface-default-tertiary)]" />
          <div className="h-3 w-full max-w-[400px] rounded bg-[var(--color-surface-default-tertiary)]" />
          <div className="h-3 w-[72%] max-w-[360px] rounded bg-[var(--color-surface-default-tertiary)]" />
        </div>
      ))}
    </div>
  );
}
