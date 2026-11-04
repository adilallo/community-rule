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
  illustrationCaption: string;
  onCreateRule: () => void;
  onAskOrganizer: () => void;
}
