export interface TripleStepStep {
  title: string;
  body: string;
}

export interface TripleStepProps {
  heading: string;
  steps: TripleStepStep[];
  ctaText: string;
  /** The button is Create rule. This serves until the page's scripts run. */
  ctaHref: string;
  className?: string;
}

export interface TripleStepViewProps extends TripleStepProps {
  headingId: string;
}
