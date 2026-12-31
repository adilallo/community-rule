import type { Metadata } from "next";
import type { ReactNode } from "react";
import messages from "../../../../../messages/en/index";
import {
  NOT_FOUND_METADATA,
  routeMetadata,
} from "../../../../../lib/siteMetadata";
import { getRuleTemplateBySlug } from "../../../../../lib/server/ruleTemplates";
import { templateReviewDocument } from "../../../../../lib/templates/governanceTemplateCatalog";

type LayoutProps = {
  children: ReactNode;
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: LayoutProps): Promise<Metadata> {
  const { slug: raw } = await params;
  const slug = decodeURIComponent(raw);
  const row = await getRuleTemplateBySlug(slug);
  const document = templateReviewDocument(slug, row);
  if (!row || !document) {
    // The page does not call `notFound()`, so Next adds no noindex here.
    return { ...NOT_FOUND_METADATA, robots: { index: false } };
  }

  const title = `${document.title} template`;
  const description =
    document.description || messages.metadata.create.description;
  return routeMetadata(`/create/review-template/${encodeURIComponent(slug)}`, {
    title,
    description,
    // The rest of /create stays out of search. The templates are in the sitemap.
    robots: { index: true, follow: true },
  });
}

export default function TemplateReviewLayout({ children }: LayoutProps) {
  return children;
}
