"use client";

import { memo } from "react";
import WorkshopOverviewView from "./WorkshopOverview.view";
import type { WorkshopOverviewProps } from "./WorkshopOverview.types";

/** Figma: "Section / Workshop Overview" (24263:45262). Room tiles carry nothing into the form. */
function WorkshopOverviewContainer({ className }: WorkshopOverviewProps) {
  return <WorkshopOverviewView className={className} />;
}

WorkshopOverviewContainer.displayName = "WorkshopOverview";

export default memo(WorkshopOverviewContainer);
