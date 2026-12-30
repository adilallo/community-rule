import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  buildLegalSyntheticPost,
  type LegalDocumentMessages,
  type LegalDocumentSlug,
} from "../../../lib/legalSyntheticPost";
import { getRequestSiteOrigin } from "../../../lib/requestSiteOrigin";
import { absoluteSiteUrl } from "../../../lib/siteMetadata";
import { CREATE_ROUTES } from "../../(app)/create/utils/createFlowPaths";
import {
  enabledPages,
  pageLiveDate,
  type SwitchedPage,
} from "../../../lib/pageSwitches";
import { getAssetPath, pageBannerArtPath } from "../../../lib/assetUtils";
import Button from "../../components/buttons/Button";
import ContentBanner from "../../components/sections/ContentBanner";
import SectionBar from "../../components/navigation/SectionBar";
import LegalAskOrganizerLink from "./LegalAskOrganizerLink";
import LegalCreateRuleLink from "./LegalCreateRuleLink";

type LegalDocumentPageProps = {
  slug: LegalDocumentSlug;
  path: string;
  page: LegalDocumentMessages;
};

const INLINE_MARK = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*/g;

/** Drawn 576 wide in the middle of a tablet, narrower than the other pages. */
const COLUMN_CLASS = "page-measure md:max-lg:max-w-[576px]";

/** One blank line of text apart, as drawn. */
const ARTICLE_COLUMN_CLASS = `${COLUMN_CLASS} flex flex-col gap-[1lh] text-medium-paragraph wrap-anywhere *:measure-medium`;

/** The cookie page has no art of its own in the design. */
const BANNER_ART = {
  privacy: "privacy",
  cookies: "privacy",
  terms: "terms",
  kit: "kit",
} as const;

const HEADING_CLASS =
  "font-bricolage-grotesque text-x-small-heading";

const LINK_CLASS =
  "underline decoration-solid underline-offset-2 focus-visible:rounded-[var(--radius-100)] focus-visible:outline-none focus-visible:shadow-[var(--shadow-focus-invert)]";

function isSafeHref(href: string): boolean {
  return (
    (href.startsWith("/") && !href.startsWith("//")) ||
    href.startsWith("https://") ||
    href.startsWith("http://") ||
    href.startsWith("mailto:")
  );
}

function LegalInlineText({ text }: { text: string }) {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;

  for (const match of text.matchAll(INLINE_MARK)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > lastIndex) {
      nodes.push(text.slice(lastIndex, matchIndex));
    }

    const [, label, href, bold] = match;
    if (bold) {
      nodes.push(<strong key={key}>{bold}</strong>);
      key += 1;
    } else if (href === "dialog:ask-organizer") {
      nodes.push(
        <LegalAskOrganizerLink
          key={key}
          label={label}
          className={LINK_CLASS}
        />,
      );
      key += 1;
    } else if (href === CREATE_ROUTES.createFirstStep) {
      nodes.push(
        <LegalCreateRuleLink
          key={key}
          label={label}
          href={href}
          className={LINK_CLASS}
        />,
      );
      key += 1;
    } else if (isSafeHref(href)) {
      const isInternal = href.startsWith("/") && !href.startsWith("//");
      nodes.push(
        isInternal ? (
          <Link key={key} href={href} className={LINK_CLASS}>
            {label}
          </Link>
        ) : (
          <a key={key} href={href} className={LINK_CLASS}>
            {label}
          </a>
        ),
      );
      key += 1;
    } else {
      nodes.push(label);
    }

    lastIndex = matchIndex + match[0].length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

/** A paragraph that sends people to a page goes while that page is a 404. */
function shownParagraphs(paragraphs: string[]): string[] {
  const enabled = enabledPages();
  const heldBack = (Object.keys(enabled) as SwitchedPage[]).filter(
    (page) => !enabled[page],
  );
  return paragraphs.filter(
    (paragraph) => !heldBack.some((page) => paragraph.includes(`](/${page})`)),
  );
}

/** The day itself, wherever the server and the reader are. */
function formatDay(day: string): string {
  return new Date(day).toLocaleDateString("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  });
}

export function legalPageMetadata(
  meta: { title: string; description: string; keywords: string[] },
  page: { banner: { title: string; description: string } },
): Metadata {
  return {
    title: meta.title,
    description: meta.description,
    keywords: meta.keywords,
    openGraph: {
      title: page.banner.title,
      description: page.banner.description,
      type: "website",
      siteName: "CommunityRule",
    },
  };
}

/**
 * Public Content page Template documents (`/privacy`, `/terms`, `/cookies`, `/kit`).
 *
 * Figma: "Privacy policy" (24556:25034), "Terms" (25218:115750) and "Kit page"
 * (25465:91396).
 */
export default async function LegalDocumentPage({
  slug,
  path,
  page,
}: LegalDocumentPageProps) {
  const origin = await getRequestSiteOrigin();
  const day =
    slug === "cookies" ? (page.banner.date ?? null) : pageLiveDate(slug);
  const post = buildLegalSyntheticPost(slug, page, day);
  const menuSections = page.sections.map(({ heading }, index) => ({
    id: `section-${index}`,
    label: heading,
  }));

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: page.banner.title,
    description: page.banner.description,
    url: absoluteSiteUrl(path, origin),
    ...(day ? { dateModified: day } : {}),
    publisher: {
      "@type": "Organization",
      name: "CommunityRule",
      url: absoluteSiteUrl("/", origin),
    },
  };

  const breadcrumbData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: absoluteSiteUrl("/", origin),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: page.banner.title,
        item: absoluteSiteUrl(path, origin),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(breadcrumbData),
        }}
      />

      <div className="section-tint relative min-h-screen overflow-x-clip text-[var(--color-content-invert-primary)] [--section-surface:#f4f3f1]">
        <ContentBanner
          post={post}
          variant="guide"
          artSrc={getAssetPath(pageBannerArtPath(BANNER_ART[slug]))}
          updatedLabel={
            day ? page.updated.replace("{date}", formatDay(day)) : undefined
          }
        />

        {slug === "cookies" ? null : (
          <SectionBar
            sections={menuSections}
            align="measure"
            palette="inverse"
          />
        )}

        <article
          className="page-container relative z-10 pb-[var(--space-1200)] pt-[var(--space-600)] md:pb-[var(--space-2400)] md:pt-[var(--space-1200)] xl:pb-[var(--space-3000)]"
          data-node-id="19003:23574"
        >
          <div className={ARTICLE_COLUMN_CLASS}>
            {page.intro.length > 0 ? (
              <div className="flex flex-col gap-[1lh]">
                {shownParagraphs(page.intro).map((paragraph) => (
                  <p key={paragraph}>
                    <LegalInlineText text={paragraph} />
                  </p>
                ))}
              </div>
            ) : null}

            {page.sections.map((section, index) => (
              <section key={section.heading} data-name="TextBlock">
                <h2 id={menuSections[index].id} className={HEADING_CLASS}>
                  {section.heading}
                </h2>
                <div className="flex flex-col gap-[1lh]">
                  {shownParagraphs(section.paragraphs).map((paragraph) => (
                    <p key={paragraph}>
                      <LegalInlineText text={paragraph} />
                    </p>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </article>

        {page.closing ? (
          <div className="page-container pb-[var(--space-1200)] lg:pb-[var(--space-1800)]">
            <div
              className={`${COLUMN_CLASS} flex flex-col items-start gap-[var(--space-400)] rounded-[var(--radius-500)] border border-[var(--color-content-invert-primary)] p-[var(--space-800)]`}
            >
              <p className="text-medium-paragraph">
                {page.closing.text}
              </p>
              <Button
                href={page.closing.href}
                palette="inverse"
                size="large"
                className="max-w-full text-center max-md:whitespace-normal"
              >
                {page.closing.button}
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}
