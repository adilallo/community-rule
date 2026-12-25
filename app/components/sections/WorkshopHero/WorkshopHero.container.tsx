"use client";

import { memo } from "react";
import { useEnabledPages } from "../../../contexts/EnabledPagesContext";
import WorkshopHeroView from "./WorkshopHero.view";
import type { WorkshopHeroProps } from "./WorkshopHero.types";

/** Figma: "Section / Workshop Hero" (24262:40645). */
function WorkshopHeroContainer({ className }: WorkshopHeroProps) {
  const { kit } = useEnabledPages();
  return <WorkshopHeroView className={className} hasKit={kit} />;
}

WorkshopHeroContainer.displayName = "WorkshopHero";

export default memo(WorkshopHeroContainer);
