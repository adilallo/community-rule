import type { Category } from "../../cards/Rule";

export interface HeroBannerProps {
  title?: string;
  subtitle?: string;
  description?: string;
}

export interface HeroBannerViewProps {
  title: string;
  subtitle: string;
  description: string;
  facilitatorCta: string;
  facilitatorHref: string;
  createRuleCta: string;
  onCreateRule: () => void;
  ruleTitle: string;
  ruleDescription: string;
  ruleCategories: Category[];
}
