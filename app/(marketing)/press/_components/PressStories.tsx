import NavLink from "../../../components/navigation/Link";
import messages from "../../../../messages/en/index";
import { PRESS_MAILTO } from "./PressContactLine";

const { stories } = messages.pages.press;

/** Each logo on its own color, drawn to fit the tile or to fill it. */
const ART: Record<string, { src: string; tile: string; fit: string }> = {
  "mutual-aid-colorado": {
    src: "/assets/case-study/case-study-mutual-aid.svg",
    tile: "bg-[var(--color-surface-default-brand-mutual-aid)]",
    fit: "object-contain px-[13.1%]",
  },
  "food-not-bombs": {
    src: "/assets/case-study/case-study-food-not-bombs.svg",
    tile: "bg-[var(--color-surface-invert-secondary)]",
    fit: "object-cover",
  },
  "boulder-county-street-medics": {
    src: "/assets/case-study/case-study-boulder-county-street-medics.svg",
    tile: "bg-[var(--color-surface-invert-brand-red)]",
    fit: "object-contain",
  },
};

/** Communities whose card offers no interview. */
const NO_INTERVIEW = new Set(["boulder-county-street-medics"]);

/** Figma: "Section / Press Stories" (24808:44996). */
export default function PressStories() {
  return (
    <section
      id="press-stories"
      aria-labelledby="press-stories-title"
      className="page-container flex scroll-mt-28 flex-col gap-[var(--space-1200)] py-[var(--space-1200)] md:py-[var(--space-1800)] lg:py-[var(--space-2400)]"
    >
      <div className="flex flex-col gap-[var(--space-400)]">
        <h2
          id="press-stories-title"
          className="font-bricolage-grotesque text-[length:28px]/[40px] font-bold text-[var(--color-content-default-primary)] md:text-large-heading"
        >
          {stories.title}
        </h2>
        <p className="page-measure ms-0 text-large-paragraph text-[var(--color-content-default-secondary)]">
          {stories.intro}
        </p>
      </div>
      <ul className="grid gap-[var(--space-400)] md:grid-cols-2 md:gap-[var(--space-600)] lg:grid-cols-3">
        {stories.items.map((story) => {
          const art = ART[story.slug];
          return (
            <li
              key={story.slug}
              className="flex min-w-0 flex-col gap-[var(--space-600)]"
            >
              <div
                className={`h-[260px] overflow-hidden rounded-[var(--radius-500)] ${art.tile}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- the community's own logo */}
                <img
                  src={art.src}
                  alt=""
                  className={`size-full ${art.fit}`}
                />
              </div>
              <div className="flex flex-col gap-[var(--space-300)]">
                <h3 className="order-2 font-bricolage-grotesque text-small-heading text-[var(--color-content-default-primary)]">
                  {story.name}
                </h3>
                <p className="order-1 text-x-small-uppercase uppercase text-[var(--color-content-default-tertiary)]">
                  {story.kind}
                </p>
                <p className="order-3 text-medium-paragraph text-[var(--color-content-default-secondary)]">
                  {story.body}
                </p>
              </div>
              <div className="flex flex-wrap gap-x-[var(--space-600)] gap-y-[var(--space-200)] [--link-line:24px] [--link-text:16px]">
                <NavLink
                  href={`/use-cases/${story.slug}`}
                  variant="paragraph"
                  palette="inverse"
                  aria-label={`${stories.readLink}, ${story.name}`}
                >
                  {stories.readLink}
                </NavLink>
                {NO_INTERVIEW.has(story.slug) ? null : (
                  <NavLink
                    href={PRESS_MAILTO}
                    variant="paragraph"
                    palette="inverse"
                    aria-label={`${stories.interviewLink}, ${story.name}`}
                  >
                    {stories.interviewLink}
                  </NavLink>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      <p className="text-small-paragraph text-[var(--color-content-default-tertiary)]">
        {stories.note}
      </p>
    </section>
  );
}
