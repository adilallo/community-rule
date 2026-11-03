export type CreditRow = {
  role: string;
  name: string;
};

export interface CreditsViewProps {
  heading: string;
  rows: CreditRow[];
}
