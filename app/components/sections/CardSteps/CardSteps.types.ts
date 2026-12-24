/** One row in the section grid; rendered with `cards/Step`. */
export interface CardStepsItem {
  text: string;
}

export interface CardStepsProps {
  title: string;
  subtitle: string;
  steps: CardStepsItem[];
  /** When set, the section CTA renders as a link. */
  seeHowItWorksHref?: string;
}

export interface CardStepsViewProps extends CardStepsProps {
  schemaJson: string;
}
