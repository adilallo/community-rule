"use client";

import { memo } from "react";
import WorkshopCircleView from "./WorkshopCircle.view";
import type { WorkshopCircleProps } from "./WorkshopCircle.types";

/** Figma: "Section / Circle 50 50" (24264:49597). */
function WorkshopCircleContainer({ className }: WorkshopCircleProps) {
  return <WorkshopCircleView className={className} />;
}

WorkshopCircleContainer.displayName = "WorkshopCircle";

export default memo(WorkshopCircleContainer);
