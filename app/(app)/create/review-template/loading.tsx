import { TemplateReviewSkeleton } from "../screens/review/TemplateReviewSkeleton";

/**
 * Figma `26166-417703`. Links to a template preload the wizard's scripts only
 * up to a loading file. Without one, a slow connection leaves the list on
 * screen for seconds. Keep it here and not above the steps, where it would
 * wipe text typed early.
 */
export default function TemplateReviewLoading() {
  return <TemplateReviewSkeleton />;
}
