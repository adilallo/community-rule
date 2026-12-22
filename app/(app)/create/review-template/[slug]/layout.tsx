import type { Metadata } from "next";
import type { ReactNode } from "react";
import messages from "../../../../../messages/en/index";
import { routeMetadata } from "../../../../../lib/siteMetadata";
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

  const templateName = document?.title ?? messages.metadata.create.title;
  const title = document?.title ? `${document.title} template` : templateName;
  const description =
    document?.description || messages.metadata.create.description;
  return routeMetadata(`/create/review-template/${encodeURIComponent(slug)}`, {
    title: {
      absolute: messages.metadata.titleTemplate.replace("%s", title),
    },
    description,
    openGraph: { title, description },
    twitter: { title, description },
  });
}

export default function TemplateReviewLayout({ children }: LayoutProps) {
  return children;
}
