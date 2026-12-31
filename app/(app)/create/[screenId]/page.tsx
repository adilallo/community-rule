import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CreateFlowScreenView } from "../screens/CreateFlowScreenView";
import { createFlowStepPath } from "../utils/createFlowPaths";
import { isValidStep } from "../utils/flowSteps";
import messages from "../../../../messages/en/index";
import type { CreateFlowStep } from "../types";
import {
  NOT_FOUND_METADATA,
  routeMetadata,
} from "../../../../lib/siteMetadata";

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
    return NOT_FOUND_METADATA;
  }
  const { title } = messages.metadata.create;
  if (raw === "completed") {
    // The page writes its own title: only the browser knows which Rule it is.
    // A second one here arrives later and would replace it in the tab.
    return routeMetadata(createFlowStepPath(raw), {
      title: null,
      openGraph: { title },
      twitter: { title },
    });
  }
  return routeMetadata(createFlowStepPath(raw), { title });
}

export default async function CreateFlowScreenPage({ params }: PageProps) {
  const { screenId: raw } = await params;

  if (!isValidStep(raw)) {
    notFound();
  }

  return <CreateFlowScreenView screenId={raw as CreateFlowStep} />;
}
