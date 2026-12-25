import type { useCreateRuleLink } from "../../../hooks";
import type { Category } from "../../cards/Rule";
import type { CommunityRuleSection } from "../../type/CommunityRule";
import type { TeamRulePartOverlayModel } from "./HeroTeamRuleOverlays";

export interface HeroBannerProps {
  title?: string;
  subtitle?: string;
  description?: string;
  /** The team's Rule from the database. The built-in copy shows until it comes. */
  storedRuleSections?: Promise<CommunityRuleSection[] | null>;
}

export interface HeroBannerViewProps {
  title: string;
  subtitle: string;
  description: string;
  facilitatorCta: string;
  facilitatorHref: string;
  createRuleCta: string;
  createRuleLink: ReturnType<typeof useCreateRuleLink>["createRuleLink"];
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
