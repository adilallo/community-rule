/**
 * Links to a template preload the wizard's scripts only up to a loading file.
 * Without one, a slow connection leaves the list on screen for seconds. Keep it
 * here and not above the steps, where it would wipe text typed early.
 */
export default function TemplateReviewLoading() {
  return (
    <div
      className="flex h-dvh max-h-dvh min-h-0 flex-col overflow-hidden bg-[var(--color-surface-default-primary)]"
      aria-busy="true"
      aria-live="polite"
    >
      <div className="h-14 w-full border-b border-[var(--color-border-default-primary)] md:h-16" />
      <div className="flex-1" />
    </div>
  );
}
