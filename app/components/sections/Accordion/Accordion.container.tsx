"use client";

import { memo, useId } from "react";
import FaqAccordionView from "./Accordion.view";
import type { FaqAccordionProps } from "./Accordion.types";

/**
 * Figma: "Sections / Accordion" (22130-889248).
 */
const FaqAccordionContainer = memo<FaqAccordionProps>((props) => {
  const headingId = useId();
  return <FaqAccordionView {...props} headingId={headingId} />;
});

FaqAccordionContainer.displayName = "FaqAccordion";

export default FaqAccordionContainer;
