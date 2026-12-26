import Button from "../../../components/buttons/Button";
import messages from "../../../../messages/en/index";
import { PRESS_MAILTO } from "./PressContactLine";

const { release, glance } = messages.pages.press;

const LABEL = "text-x-small-uppercase uppercase";

/** Figma: "Section / Press Release" (24810:39764). Names no embargo date. */
export default function PressFacts() {
  return (
    <section
      aria-labelledby="press-release-title"
      className="page-container page-cols items-start gap-y-[var(--space-600)] pb-[var(--space-1200)] pt-[var(--space-600)] md:pb-[var(--space-1800)] md:pt-[var(--space-800)] lg:pb-[var(--space-2400)] lg:pt-[var(--space-1200)]"
    >
      <div className="col-span-full flex flex-col items-start gap-[var(--space-600)] rounded-[var(--radius-500)] bg-[var(--color-surface-default-secondary)] px-[var(--space-500)] py-[var(--space-600)] md:p-[var(--space-1000)] lg:col-span-7 lg2:col-span-8">
        <h2
          id="press-release-title"
          className="font-bricolage-grotesque text-medium-heading text-[var(--color-content-default-primary)]"
        >
          {release.title}
        </h2>
        <p className="text-large-paragraph text-[var(--color-content-default-secondary)]">
          {release.body}
        </p>
        <Button
          href={PRESS_MAILTO}
          buttonType="outline"
          palette="default"
          size="large"
          className="max-md:whitespace-normal"
        >
          {release.button}
        </Button>
      </div>
      <div className="col-span-full flex flex-col gap-[var(--space-200)] rounded-[var(--radius-500)] bg-[var(--color-surface-invert-brand-primary)] px-[var(--space-500)] py-[var(--space-600)] text-[var(--color-content-invert-primary)] md:px-[var(--space-800)] md:pt-[var(--space-800)] lg:col-span-5 lg2:col-span-4">
        <h2 className="font-bricolage-grotesque text-small-heading">
          {glance.title}
        </h2>
        <dl className="flex flex-col gap-[var(--space-200)]">
          {glance.facts.map((fact) => (
            <div
              key={fact.label}
              className="flex flex-col gap-[var(--space-100)] border-b border-black/25 py-[var(--space-400)]"
            >
              <dt className={LABEL}>{fact.label}</dt>
              <dd className="text-medium-paragraph">{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
