"use client";

import { memo } from "react";
import WorkshopHeroView from "./WorkshopHero.view";
import type { WorkshopHeroProps } from "./WorkshopHero.types";

/** Figma: "Section / Workshop Hero" (24262:40645). */
function WorkshopHeroContainer({ className }: WorkshopHeroProps) {
  return <WorkshopHeroView className={className} />;
}

WorkshopHeroContainer.displayName = "WorkshopHero";

export default memo(WorkshopHeroContainer);
