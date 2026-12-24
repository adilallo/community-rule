"use client";

import { useTranslation } from "../../../contexts/MessagesContext";
import SectionHeader from "../../type/SectionHeader";
import Step from "../../cards/Step";
import Button from "../../buttons/Button";
import type { CardStepsViewProps } from "./CardSteps.types";

function CardStepsView({
  title,
  subtitle,
  steps,
  seeHowItWorksHref,
  schemaJson,
}: CardStepsViewProps) {
  const t = useTranslation();

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: schemaJson }}
      />
      <section
        className="page-container section-space heading-gap flex flex-col"
        data-figma-node="17434:19695"
      >
        <SectionHeader title={title} subtitle={subtitle} />

        <ol className="m-0 grid list-none grid-cols-1 gap-[var(--space-400)] p-0 md:gap-[var(--space-600)] lg:grid-cols-3">
          {steps.map((item, index) => (
            <li key={item.text} className="min-w-0">
              <Step number={index + 1} text={item.text} />
            </li>
          ))}
        </ol>

        <div className="flex justify-center">
          <Button
            buttonType="outline"
            palette="default"
            size="large"
            href={seeHowItWorksHref}
          >
            {t("cardSteps.buttons.seeHowItWorks")}
          </Button>
        </div>
      </section>
    </>
  );
}

export default CardStepsView;
