import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import messages from "../messages/en/index";
import { getTranslation } from "../lib/i18n/getTranslation";
import { NO_INDEX_ROBOTS, routeMetadata } from "../lib/siteMetadata";
import { MAIN_CONTENT_ID } from "../lib/mainContent";
import { isPrivacyPolicyEnabled } from "../lib/privacyPolicyEnabled";
import marketingMessages from "../messages/en/marketing";
import { getGovernanceTemplateCatalogEntry } from "../lib/templates/governanceTemplateCatalog";
import Icon from "./components/asset/icon";
import Button from "./components/buttons/Button";
import ConditionalNavigation from "./components/navigation/ConditionalNavigation";
import SkipToContent from "./components/navigation/SkipToContent";
import { AuthModalProvider } from "./contexts/AuthModalContext";
import { MessagesProvider } from "./contexts/MessagesContext";

export const metadata: Metadata = routeMetadata("/404", {
  title: messages.metadata.notFound.title,
  description: messages.metadata.notFound.description,
  robots: NO_INDEX_ROBOTS,
});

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
      className="pointer-events-none absolute top-[-0.245em] left-1/2 -z-10 w-[3.26em] max-w-none -translate-x-[47%] text-[var(--color-content-default-brand-secondary)]"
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
 * Figma: "404 Page" (22078-808557). It has the site header and no footer. Root
 * `not-found` renders outside the group layouts, so it brings its own shell.
 */
export default function NotFound() {
  const t = (key: string) => getTranslation(messages, key);

  const templateEntries = NOT_FOUND_TEMPLATE_SLUGS.map((slug) =>
    getGovernanceTemplateCatalogEntry(slug),
  ).filter((e): e is NonNullable<typeof e> => e != null);

  return (
    <MessagesProvider messages={marketingMessages}>
      <AuthModalProvider privacyEnabled={isPrivacyPolicyEnabled()}>
        <SkipToContent />
        <Suspense fallback={null}>
          <ConditionalNavigation />
        </Suspense>
        <main
          id={MAIN_CONTENT_ID}
          tabIndex={-1}
          className="page-margins flex flex-1 flex-col items-center overflow-x-clip bg-[var(--color-surface-default-primary)] py-16 text-center outline-none"
          aria-labelledby="not-found-heading"
        >
          <div className="flex w-full max-w-[480px] flex-col items-center">
            <p
              className="relative isolate font-bricolage-grotesque text-[clamp(5.5rem,24vw,13.75rem)] leading-none font-extrabold tracking-[-0.018em] text-[var(--color-content-default-brand-primary)]"
              aria-hidden="true"
            >
              <NotFoundPetals />
              {t("pages.notFoundPage.codeTitle")}
            </p>
            <div
              className="relative mt-2 h-1.5 w-[120px] rounded-full bg-[var(--color-surface-invert-brand-secondary)]"
              aria-hidden="true"
            />
            <h1
              id="not-found-heading"
              className="relative mt-8 font-bricolage-grotesque text-medium-display text-[var(--color-content-default-primary)]"
            >
              {t("pages.notFoundPage.heading")}
            </h1>
            <p className="mt-6 max-w-[443px] text-large-paragraph text-[var(--color-gray-150)]">
              {t("pages.notFoundPage.description")}
            </p>
            <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row">
              <Button
                href="/"
                size="large"
                leadingIcon={<Icon name="arrow_back" size={20} />}
              >
                {t("pages.notFoundPage.goHomeCta")}
              </Button>
              <Button href="/templates" size="large" buttonType="outline">
                {t("pages.notFoundPage.browseTemplatesCta")}
              </Button>
            </div>
          </div>
          <p className="mt-12 text-small-paragraph text-[var(--color-content-default-tertiary)]">
            {t("pages.notFoundPage.templateHint")}
          </p>
          <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-3">
            {templateEntries.map((entry) => (
              <li key={entry.slug}>
                <Link
                  href={`/create/review-template/${entry.slug}`}
                  className={`${entry.backgroundColor} inline-flex h-[37px] items-center rounded-full px-[15px] font-bricolage-grotesque text-xx-small-heading text-[var(--color-content-invert-primary)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-border-invert-primary)]`}
                >
                  {entry.title}
                </Link>
              </li>
            ))}
          </ul>
        </main>
      </AuthModalProvider>
    </MessagesProvider>
  );
}
