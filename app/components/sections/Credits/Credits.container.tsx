"use client";

/**
 * Figma: "Section / Credits" (24240:1547)
 */

import { memo } from "react";
import { useMessages } from "../../../contexts/MessagesContext";
import CreditsView from "./Credits.view";

const CreditsContainer = memo(() => {
  const copy = useMessages().pages.about.credits;
  return <CreditsView heading={copy.heading} rows={copy.rows} />;
});

CreditsContainer.displayName = "Credits";

export default CreditsContainer;
