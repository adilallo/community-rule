"use client";

import { memo } from "react";
import { useSchemaData } from "../../../hooks";
import CardStepsView from "./CardSteps.view";
import type { CardStepsProps } from "./CardSteps.types";

/**
 * Figma: "Section / Card Steps" (17434:19695).
 * Composes **`cards/Step`** (Figma Card / Step), not **`progress/Stepper`**.
 */
const CardStepsContainer = memo<CardStepsProps>(
  ({ title, subtitle, steps, seeHowItWorksHref }) => {
    const schemaData = useSchemaData({
      type: "HowTo",
      name: title,
      description: subtitle,
      steps: steps.map((item) => ({
        name: item.text,
        text: item.text,
      })),
    });

    const schemaJson = JSON.stringify(schemaData);

    return (
      <CardStepsView
        title={title}
        subtitle={subtitle}
        steps={steps}
        seeHowItWorksHref={seeHowItWorksHref}
        schemaJson={schemaJson}
      />
    );
  },
);

CardStepsContainer.displayName = "CardSteps";

export default CardStepsContainer;
