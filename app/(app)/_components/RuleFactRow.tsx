/** One line of the facts under a Rule, inside a `dl`. */
export function RuleFactRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-[var(--space-400)] border-b border-[var(--color-border-default-primary)] py-[var(--space-300)]">
      <dt className="w-[132px] shrink-0 text-small-label text-[var(--color-content-invert-tertiary)]">
        {label}
      </dt>
      <dd className="min-w-0 flex-1 text-medium-paragraph text-[var(--color-content-invert-primary)] break-words">
        {value}
      </dd>
    </div>
  );
}
