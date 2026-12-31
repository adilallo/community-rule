import { getRuleTemplateBySlug } from "../../../../../lib/server/ruleTemplates";
import NotFoundPage from "../../../../_components/NotFoundPage";
import { ShowMissingPage } from "../../context/MissingPageContext";
import { TemplateReviewScreen } from "../../screens/review/TemplateReviewScreen";
import { TemplateReviewSkeleton } from "../../screens/review/TemplateReviewSkeleton";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function ReviewTemplatePage({ params }: PageProps) {
  const { slug } = await params;
  const template = await getRuleTemplateBySlug(decodeURIComponent(slug));
  if (!template) {
    return (
      <ShowMissingPage page={<NotFoundPage />}>
        <TemplateReviewSkeleton />
      </ShowMissingPage>
    );
  }
  return <TemplateReviewScreen template={template} />;
}
