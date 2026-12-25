import type { BlogPost } from "./content";

export type LegalDocumentSlug = "privacy" | "terms" | "cookies" | "kit";

export type LegalDocumentSection = {
  heading: string;
  paragraphs: string[];
};

export type LegalDocumentMessages = {
  banner: {
    title: string;
    description: string;
    author: string;
    /** Only for a page without a switch; the others get their day from a setting. */
    date?: string;
  };
  updated: string;
  intro: string[];
  sections: LegalDocumentSection[];
  closing?: { text: string; button: string; href: string };
};

const PATH_BY_SLUG: Record<LegalDocumentSlug, string> = {
  privacy: "/privacy",
  terms: "/terms",
  cookies: "/cookies",
  kit: "/kit",
};

export function legalPathForSlug(slug: LegalDocumentSlug): string {
  return PATH_BY_SLUG[slug];
}

/**
 * Builds a {@link BlogPost}-shaped object so legal pages can reuse
 * `ContentBanner` (guide variant) without a markdown file.
 */
export function buildLegalSyntheticPost(
  slug: LegalDocumentSlug,
  page: LegalDocumentMessages,
  date: string | null,
): BlogPost {
  return {
    slug: `__legal__:${slug}`,
    frontmatter: {
      title: page.banner.title,
      description: page.banner.description,
      author: page.banner.author,
      date: date ?? "",
    },
    content: "",
    htmlContent: "",
    filePath: `messages/en/pages/${slug}.json`,
    lastModified: new Date(date ?? 0),
  };
}
