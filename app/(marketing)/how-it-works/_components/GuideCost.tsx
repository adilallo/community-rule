import messages from "../../../../messages/en/index";
import LegalAskOrganizerLink from "../../_components/LegalAskOrganizerLink";
import LinkedText from "./LinkedText";
import { LIGHT_PANEL_LINK_CLASS } from "./textLink";

const { cost, links } = messages.pages.howItWorks;

/**
 * Figma: "Section / What a Rule costs" (27491:531159).
 */
export default function GuideCost() {
  return (
    <section
      data-figma-node="27491:531159"
      aria-labelledby="what-a-rule-costs"
      className="mx-auto max-w-[1440px] py-[var(--space-1000)] md:py-[var(--space-1800)] lg:px-[var(--space-600)] lg:py-[80px]"
    >
      <div className="flex flex-col gap-[var(--space-800)] bg-[var(--color-surface-invert-brand-primary)] px-[var(--space-500)] py-[var(--space-1000)] text-[var(--color-content-invert-primary)] md:px-[var(--space-800)] md:py-[var(--space-1800)] lg:grid lg:grid-cols-12 lg:items-baseline lg:gap-[var(--space-600)] lg:rounded-[var(--radius-500)] lg:px-[var(--space-1000)] lg:py-[80px]">
        <h2
          id="what-a-rule-costs"
          className="font-bricolage-grotesque text-small-display md:text-medium-display lg:col-span-7 lg2:text-large-display"
        >
          {cost.title}
        </h2>
        <div className="flex flex-col gap-[var(--space-600)] text-large-paragraph lg:col-span-5">
          <p>{cost.body}</p>
          <div className="flex flex-col gap-[var(--space-200)]">
            <h3 className="font-bricolage-grotesque text-x-small-heading">
              {cost.unsure.title}
            </h3>
            <p>
              <LinkedText text={cost.unsure.body} phrase={links.tellUs}>
                <LegalAskOrganizerLink
                  label={links.tellUs}
                  className={LIGHT_PANEL_LINK_CLASS}
                />
              </LinkedText>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
