import { notFound } from "next/navigation";
import { getRuleTemplateBySlug } from "../../../../../lib/server/ruleTemplates";
import { TemplateReviewScreen } from "../../screens/review/TemplateReviewScreen";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function ReviewTemplatePage({ params }: PageProps) {
  const { slug } = await params;
  const template = await getRuleTemplateBySlug(decodeURIComponent(slug));
  if (!template) notFound();
  return <TemplateReviewScreen template={template} />;
}
