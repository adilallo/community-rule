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
import { isPrivacyPolicyEnabled } from "../../../lib/privacyPolicyEnabled";
import ContentBanner from "../../components/sections/ContentBanner";
import LegalAskOrganizerLink from "./LegalAskOrganizerLink";

type LegalDocumentPageProps = {
  slug: LegalDocumentSlug;
  path: string;
  page: LegalDocumentMessages;
};

const INLINE_LINK = /\[([^\]]+)\]\(([^)]+)\)/g;

const ARTICLE_COLUMN_CLASS =
  "mx-auto flex w-full flex-col gap-[var(--space-800)] text-[var(--color-content-default-primary)] text-medium-paragraph sm:max-w-[390px] sm:text-large-paragraph md:max-w-[472px] lg:max-w-[700px] lg:text-x-large-paragraph xl:max-w-none xl:text-xx-large-paragraph";

const LINK_CLASS = "underline decoration-solid underline-offset-2";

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

  for (const match of text.matchAll(INLINE_LINK)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > lastIndex) {
      nodes.push(text.slice(lastIndex, matchIndex));
    }

    const label = match[1];
    const href = match[2];
    if (href === "dialog:ask-organizer") {
      nodes.push(<LegalAskOrganizerLink key={key} label={label} />);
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

/** A sentence that sends people to `/privacy` goes while that page is a 404. */
function shownParagraphs(paragraphs: string[]): string[] {
  return isPrivacyPolicyEnabled()
    ? paragraphs
    : paragraphs.filter((paragraph) => !paragraph.includes("](/privacy)"));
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
 * Public Content page Template documents (`/privacy`, `/terms`, `/cookies`, `/kit`, `/press`).
 *
 * Figma: "Content page Template" (19003:23305) — ContentBanner guide
 * (22078:806964) + article column (19003:23574). Body stacks follow
 * Type / Text Block (22001:29793): heading + paragraphs. Omits Related
 * articles, Ask Organizer, and decorative shapes.
 * https://www.figma.com/design/agv0VBLiBlcnSAaiAORgPR/Community-Rule-System?node-id=19003-23305
 */
export default async function LegalDocumentPage({
  slug,
  path,
  page,
}: LegalDocumentPageProps) {
  const origin = await getRequestSiteOrigin();
  const post = buildLegalSyntheticPost(slug, page);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: page.banner.title,
    description: page.banner.description,
    url: absoluteSiteUrl(path, origin),
    dateModified: page.banner.date,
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

      <div className="relative min-h-screen overflow-x-hidden bg-transparent">
        <ContentBanner
          post={post}
          variant="guide"
          updatedLabel={page.updated}
        />

        <article
          className="relative z-10 flex w-full justify-center p-[var(--space-600)] sm:px-0 sm:py-[var(--space-800)] xl:px-[calc(268/1440*100%)]"
          data-node-id="19003:23574"
        >
          <div className={ARTICLE_COLUMN_CLASS}>
            {page.intro.length > 0 ? (
              <div className="flex flex-col gap-[1em]">
                {shownParagraphs(page.intro).map((paragraph) => (
                  <p key={paragraph}>
                    <LegalInlineText text={paragraph} />
                  </p>
                ))}
              </div>
            ) : null}

            {page.sections.map((section) => (
              <section
                key={section.heading}
                className="flex w-full flex-col gap-[var(--space-200)]"
                data-name="TextBlock"
              >
                <h2 className="w-full font-bold">{section.heading}</h2>
                <div className="flex flex-col gap-[1em]">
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
      </div>
    </>
  );
}
