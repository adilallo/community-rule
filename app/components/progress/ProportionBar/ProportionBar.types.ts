import type { ProportionBarStateValue } from "../../../../lib/propNormalization";

export type ProportionBarState = ProportionBarStateValue;

export interface ProportionBarProps {
  progress?: ProportionBarState;
  className?: string;
}

export interface ProportionBarViewProps {
  progress: ProportionBarState;
  className: string;
}
