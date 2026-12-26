"use client";

import { useTranslation } from "../../../contexts/MessagesContext";

const SHAPE = "bg-[var(--color-surface-default-tertiary)]";

/**
 * Gray shapes in the place of the template cards. The `rule-*` values are those
 * of the real cards, so the page below them hardly moves.
 */
export function GovernanceTemplateGridSkeleton({
  count,
  hasSize = true,
}: {
  count: number;
  hasSize?: boolean;
}) {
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
          className="rule-m flex animate-pulse flex-col bg-[var(--color-surface-default-secondary)] motion-reduce:animate-none lg:rule-l"
        >
          <div className="flex items-center gap-[var(--rule-mark-space)] border-b border-transparent pb-[var(--rule-mark-space)]">
            <div
              className={`size-[var(--rule-mark)] shrink-0 rounded-full ${SHAPE}`}
            />
            <div className="border-l border-transparent" />
            <div className="flex min-w-0 flex-1 flex-col gap-[var(--rule-tag-gap)]">
              <div className="flex h-[var(--rule-title-line)] items-center">
                <div
                  className={`h-5 w-full max-w-[180px] rounded lg:h-7 ${SHAPE}`}
                />
              </div>
              {hasSize ? (
                <div className="flex h-5 items-center">
                  <div
                    className={`h-2.5 w-full max-w-[110px] rounded ${SHAPE}`}
                  />
                </div>
              ) : null}
            </div>
          </div>
          <div>
            {["w-full", "w-[72%]"].map((width) => (
              <div
                key={width}
                className="flex h-[var(--rule-text-line)] items-center"
              >
                <div
                  className={`h-3 max-w-[640px] rounded ${width} ${SHAPE}`}
                />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
