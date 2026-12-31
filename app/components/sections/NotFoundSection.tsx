import Link from "next/link";
import messages from "../../../messages/en/index";
import { getTranslation } from "../../../lib/i18n/getTranslation";
import { getGovernanceTemplateCatalogEntry } from "../../../lib/templates/governanceTemplateCatalog";
import Icon from "../asset/icon";
import Button from "../buttons/Button";

const NOT_FOUND_TEMPLATE_SLUGS = [
  "consensus",
  "do-ocracy",
  "devolution",
  "solidarity-network",
] as const;

/** The petals behind the numeral, measured against its size so they shrink with it. */
function NotFoundPetals() {
  return (
    <svg
      viewBox="0 0 1636 645"
      fill="currentColor"
      aria-hidden="true"
      className="pointer-events-none absolute top-[-0.245em] left-1/2 -z-10 w-[3.26em] max-w-none -translate-x-[47%] text-[var(--color-content-default-brand-secondary)] md:max-lg:w-[3.158em] md:max-lg:-translate-x-1/2"
    >
      {[
        [98, 282],
        [290, 209],
        [482, 282],
        [802, 418],
        [994, 282],
        [1186, 209],
        [1378, 282],
        [1537, 436],
      ].map(([cx, cy]) => (
        <ellipse key={cx} cx={cx} cy={cy} rx={98.5} ry={209} />
      ))}
    </svg>
  );
}

/**
 * Figma: "404 Page" (22078-808557, at 768 25980-86718), under the header. A
 * page inside a route group keeps that group's header, so each group shows
 * this part alone.
 */
export default function NotFoundSection() {
  const t = (key: string) => getTranslation(messages, key);

  const templateEntries = NOT_FOUND_TEMPLATE_SLUGS.map((slug) =>
    getGovernanceTemplateCatalogEntry(slug),
  ).filter((e): e is NonNullable<typeof e> => e != null);

  return (
    <div className="page-margins flex flex-1 flex-col items-center overflow-x-clip bg-[var(--color-surface-default-primary)] py-16 text-center md:max-lg:justify-center">
      <div className="flex w-full max-w-[480px] flex-col items-center md:max-lg:max-w-[355px]">
        <p
          className="relative isolate font-bricolage-grotesque text-[clamp(5.5rem,24vw,13.75rem)] leading-none font-extrabold tracking-[-0.018em] text-[var(--color-content-default-brand-primary)] md:max-lg:mt-[0.245em] md:max-lg:text-[163px]"
          aria-hidden="true"
        >
          <NotFoundPetals />
          {t("pages.notFoundPage.codeTitle")}
        </p>
        <div
          className="relative mt-2 h-1.5 w-[120px] rounded-full bg-[var(--color-surface-invert-brand-secondary)] md:max-lg:mt-1.5 md:max-lg:h-1 md:max-lg:w-[89px]"
          aria-hidden="true"
        />
        <h1
          id="not-found-heading"
          className="relative mt-8 section-title text-[var(--color-content-default-primary)] md:max-lg:mt-6"
        >
          {t("pages.notFoundPage.heading")}
        </h1>
        <p className="mt-6 body-text text-[var(--color-gray-150)] md:max-lg:mt-2">
          {t("pages.notFoundPage.description")}
        </p>
        <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row md:max-lg:mt-6 md:max-lg:gap-3">
          <Button
            href="/"
            size="large"
            leadingIcon={<Icon name="arrow_back" size={20} />}
            className="md:max-lg:button-s md:max-lg:[&>span]:hidden"
          >
            {t("pages.notFoundPage.goHomeCta")}
          </Button>
          <Button
            href="/templates"
            size="large"
            buttonType="outline"
            className="md:max-lg:button-s"
          >
            {t("pages.notFoundPage.browseTemplatesCta")}
          </Button>
        </div>
      </div>
      <p className="mt-12 text-small-paragraph text-[var(--color-content-default-tertiary)] md:max-lg:mt-9">
        {t("pages.notFoundPage.templateHint")}
      </p>
      <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-3 md:max-lg:mt-[15px] md:max-lg:gap-x-3">
        {templateEntries.map((entry) => (
          <li key={entry.slug}>
            <Link
              href={`/create/review-template/${entry.slug}`}
              className={`${entry.backgroundColor} inline-flex h-[37px] items-center rounded-full px-[15px] font-bricolage-grotesque text-xx-small-heading text-[var(--color-content-invert-primary)] motion-control hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-border-invert-primary)] md:max-lg:h-7 md:max-lg:px-3`}
            >
              {entry.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
