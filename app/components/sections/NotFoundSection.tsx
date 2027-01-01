import messages from "../../../messages/en/index";
import { getTranslation } from "../../../lib/i18n/getTranslation";
import { getGovernanceTemplateCatalogEntry } from "../../../lib/templates/governanceTemplateCatalog";
import Icon from "../asset/icon";
import Button from "../buttons/Button";
import PrefetchOnReachLink from "../navigation/PrefetchOnReachLink";

const NOT_FOUND_TEMPLATE_SLUGS = [
  "consensus",
  "do-ocracy",
  "devolution",
  "solidarity-network",
] as const;

const PETALS = [
  [98, 282],
  [290, 209],
  [482, 282],
  [802, 418],
  [994, 282],
  [1186, 209],
  [1378, 282],
  [1537, 436],
];

/** On phones they stand closer together, over the numeral. */
const PHONE_PETALS = [
  [98.5, 282],
  [290, 209],
  [482, 282],
  [474, 455],
  [659, 318],
  [851, 245],
  [1043, 318],
  [1243, 474],
];

function Petals({
  petals,
  viewBox,
  className,
}: {
  petals: number[][];
  viewBox: string;
  className: string;
}) {
  return (
    <svg
      viewBox={viewBox}
      fill="currentColor"
      aria-hidden="true"
      className={`text-[var(--color-content-default-brand-secondary)] ${className}`}
    >
      {petals.map(([cx, cy]) => (
        <ellipse key={cx} cx={cx} cy={cy} rx={98.5} ry={209} />
      ))}
    </svg>
  );
}

/**
 * Figma: "404 Page" (22078-808557, at 768 25980-86718, at 390 25980-86803),
 * under the header. A page inside a route group keeps that group's header, so
 * each group shows this part alone.
 */
export default function NotFoundSection() {
  const t = (key: string) => getTranslation(messages, key);

  const templateEntries = NOT_FOUND_TEMPLATE_SLUGS.map((slug) =>
    getGovernanceTemplateCatalogEntry(slug),
  ).filter((e): e is NonNullable<typeof e> => e != null);

  return (
    <div className="page-margins flex flex-1 flex-col items-center overflow-x-clip bg-[var(--color-surface-default-primary)] pt-8 pb-14 text-center md:justify-center md:py-16 lg:justify-start">
      <div className="flex w-full flex-col items-center md:max-w-[355px] lg:max-w-[480px]">
        <Petals
          petals={PHONE_PETALS}
          viewBox="0 0 1342 683"
          className="mb-8 w-[298px] max-w-full md:hidden"
        />
        <p
          className="relative isolate font-bricolage-grotesque text-[140px] leading-[220px] font-extrabold tracking-[-0.018em] text-[var(--color-content-default-brand-primary)] md:mt-[0.245em] md:text-[163px] md:leading-none lg:mt-0 lg:text-[clamp(5.5rem,24vw,13.75rem)] lg:leading-none"
          aria-hidden="true"
        >
          {/* Measured against the numeral, so they shrink with it. */}
          <Petals
            petals={PETALS}
            viewBox="0 0 1636 645"
            className="pointer-events-none absolute top-[-0.245em] left-1/2 -z-10 w-[3.158em] max-w-none -translate-x-1/2 max-md:hidden lg:w-[3.26em] lg:-translate-x-[47%]"
          />
          {t("pages.notFoundPage.codeTitle")}
        </p>
        <div
          className="relative mt-5 h-1.5 w-[120px] rounded-full bg-[var(--color-surface-invert-brand-secondary)] md:mt-1.5 md:h-1 md:w-[89px] lg:mt-2 lg:h-1.5 lg:w-[120px]"
          aria-hidden="true"
        />
        <h1
          id="not-found-heading"
          className="relative mt-5 section-title text-[var(--color-content-default-primary)] md:mt-6 lg:mt-8"
        >
          {t("pages.notFoundPage.heading")}
        </h1>
        <p className="mt-5 body-text text-[var(--color-gray-150)] md:mt-2 lg:mt-6">
          {t("pages.notFoundPage.description")}
        </p>
        <div className="mt-5 flex w-full flex-col gap-3 md:mt-6 md:flex-row md:justify-center lg:mt-10 lg:gap-4">
          <Button
            href="/"
            size="large"
            leadingIcon={<Icon name="arrow_back" size={20} />}
            className="text-center max-md:whitespace-normal md:max-lg:button-s md:max-lg:[&>span]:hidden"
          >
            {t("pages.notFoundPage.goHomeCta")}
          </Button>
          <Button
            href="/templates"
            size="large"
            buttonType="outline"
            className="text-center max-md:whitespace-normal md:max-lg:button-s"
          >
            {t("pages.notFoundPage.browseTemplatesCta")}
          </Button>
        </div>
      </div>
      <p className="mt-10 text-small-paragraph text-[var(--color-content-default-tertiary)] md:mt-9 lg:mt-12">
        {t("pages.notFoundPage.templateHint")}
      </p>
      <ul className="mt-5 flex flex-wrap items-center justify-center gap-3 md:mt-[15px] lg:mt-5 lg:gap-x-4">
        {templateEntries.map((entry) => (
          <li key={entry.slug}>
            <PrefetchOnReachLink
              href={`/create/review-template/${entry.slug}`}
              className={`${entry.backgroundColor} inline-flex min-h-[37px] items-center rounded-full px-[15px] text-medium-label text-[var(--color-content-invert-primary)] lg:font-display lg:[font-variation-settings:'opsz'_14,'wdth'_100] lg:text-xx-small-heading motion-control hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-border-invert-primary)] md:max-lg:min-h-7 md:max-lg:px-3`}
            >
              {entry.title}
            </PrefetchOnReachLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
