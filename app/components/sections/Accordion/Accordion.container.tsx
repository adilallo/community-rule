"use client";

import { memo, useId } from "react";
import FaqAccordionView from "./Accordion.view";
import type { FaqAccordionProps } from "./Accordion.types";

/**
 * Figma: "Sections / Accordion" (22130-889248), and the two sets of rows on
 * How it works (27491-531167, 27491-531178).
 */
const FaqAccordionContainer = memo<FaqAccordionProps>((props) => {
  const generatedId = useId();
  return <FaqAccordionView {...props} headingId={props.id ?? generatedId} />;
});

FaqAccordionContainer.displayName = "FaqAccordion";

export default FaqAccordionContainer;
