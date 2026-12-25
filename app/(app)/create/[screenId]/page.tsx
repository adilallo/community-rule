import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CreateFlowScreenView } from "../screens/CreateFlowScreenView";
import { createFlowStepPath, CREATE_ROUTES } from "../utils/createFlowPaths";
import { CREATE_FLOW_STEP_TITLES } from "../utils/createFlowStepTitles";
import { isValidStep } from "../utils/flowSteps";
import messages from "../../../../messages/en/index";
import type { CreateFlowStep } from "../types";
import { routeMetadata } from "../../../../lib/siteMetadata";

/**
 * Single dynamic route for the whole create wizard (every step in `FLOW_STEP_ORDER`).
 *
 * Only **canonical** `screenId` values from `CreateFlowStep` are valid. Old placeholder
 * segments from pre-product shells are not redirected — unknown slugs `notFound()`.
 */

interface PageProps {
  params: Promise<{ screenId: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { screenId: raw } = await params;
  if (!isValidStep(raw)) {
    return routeMetadata(`${CREATE_ROUTES.createRoot}/${raw}`);
  }
  return routeMetadata(createFlowStepPath(raw), {
    title: {
      absolute: messages.metadata.titleTemplate.replace(
        "%s",
        CREATE_FLOW_STEP_TITLES[raw],
      ),
    },
  });
}

export default async function CreateFlowScreenPage({ params }: PageProps) {
  const { screenId: raw } = await params;

  if (!isValidStep(raw)) {
    notFound();
  }

  return <CreateFlowScreenView screenId={raw as CreateFlowStep} />;
}
