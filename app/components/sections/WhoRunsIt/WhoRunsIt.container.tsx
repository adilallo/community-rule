"use client";

import { memo } from "react";
import WhoRunsItView from "./WhoRunsIt.view";
import type { WhoRunsItProps } from "./WhoRunsIt.types";

/** Figma: "Section / Who Runs It" (24265:50770). Names no fee. */
function WhoRunsItContainer({ className }: WhoRunsItProps) {
  return <WhoRunsItView className={className} />;
}

WhoRunsItContainer.displayName = "WhoRunsIt";

export default memo(WhoRunsItContainer);
