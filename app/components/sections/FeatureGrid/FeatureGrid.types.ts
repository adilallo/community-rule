export interface FeatureGridProps {
  title?: string;
  subtitle?: string;
  className?: string;
}

export interface Feature {
  backgroundColor: string;
  title: string;
  description: string;
  descriptionClassName: string;
  iconSrc: string;
}

export interface FeatureGridViewProps extends FeatureGridProps {
  features: Feature[];
  labelledBy?: string;
}
