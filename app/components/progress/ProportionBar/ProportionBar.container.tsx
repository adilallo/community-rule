"use client";

/**
 * Figma: "Progress / Bar" (17790:19708)
 */

import { memo } from "react";
import { ProportionBarView } from "./ProportionBar.view";
import type { ProportionBarProps } from "./ProportionBar.types";

const ProportionBarContainer = memo<ProportionBarProps>(
  ({ progress = "3-2", className = "" }) => (
    <ProportionBarView progress={progress} className={className} />
  ),
);

ProportionBarContainer.displayName = "ProportionBar";

export default ProportionBarContainer;
