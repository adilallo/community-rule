import type { useCreateRuleLink } from "../../../hooks";
import type { Category } from "../../cards/Rule";
import type { CommunityRuleSection } from "../../type/CommunityRule";
import type { TeamRulePartOverlayModel } from "./HeroTeamRuleOverlays";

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
  createRuleLink: ReturnType<typeof useCreateRuleLink>;
  ruleTitle: string;
  ruleDescription: string;
  ruleCategories: Category[];
  ruleAriaLabel: string;
  onOpenRule: () => void;
  fullRuleOpen: boolean;
  fullRuleSections: CommunityRuleSection[];
  onCloseFullRule: () => void;
  partOverlay: TeamRulePartOverlayModel | null;
  onClosePart: () => void;
}
