import type { ReactNode } from "react";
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
  /**
   * A message above the headline. From 1024 it takes the free room there, level
   * with the top of the card, and the headline stays where it is.
   */
  notice?: ReactNode;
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
  notice?: ReactNode;
}
