import type { useCreateRuleLink } from "../../../hooks";

export interface YourTurnViewProps {
  heading: string;
  body: string;
  createRule: string;
  facilitator: string;
  facilitatorHref: string;
  questionsLead: string;
  faq: string;
  faqHref: string;
  or: string;
  askOrganizer: string;
  artAlt: string;
  /** The rule nobody wrote down, one entry per crossed out line. */
  artCrossedOut: string[];
  artAnswer: string;
  createRuleLink: ReturnType<typeof useCreateRuleLink>["createRuleLink"];
  onAskOrganizer: () => void;
}
