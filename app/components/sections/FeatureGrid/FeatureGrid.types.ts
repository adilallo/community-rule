import type { IconName } from "../../asset/icon";

export interface FeatureGridProps {
  title?: string;
  subtitle?: string;
  className?: string;
}

export interface Feature {
  toneClassName: string;
  title: string;
  description: string;
  icon: IconName;
  href?: string;
}

export interface FeatureGridViewProps extends FeatureGridProps {
  features: Feature[];
  labelledBy?: string;
}
