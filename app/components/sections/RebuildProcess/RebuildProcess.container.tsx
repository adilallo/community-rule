"use client";

/**
 * Figma: "Section / Rebuild Process" (24237:1085)
 */

import { memo } from "react";
import { useMessages } from "../../../contexts/MessagesContext";
import RebuildProcessView from "./RebuildProcess.view";

const RebuildProcessContainer = memo(() => {
  const copy = useMessages().pages.about.rebuildProcess;
  return <RebuildProcessView {...copy} />;
});

RebuildProcessContainer.displayName = "RebuildProcess";

export default RebuildProcessContainer;
