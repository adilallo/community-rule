export type HistoryAccent = "brand" | "positive";

export type HistoryRun = {
  text: string;
  emphasis?: boolean;
  lang?: string;
};

export type HistoryItem =
  | {
      kind: "entry";
      date: string;
      accent: HistoryAccent;
      body: HistoryRun[];
    }
  | {
      kind: "callout";
      title: string;
      body: string;
    };

export interface HistoryViewProps {
  heading: string;
  items: HistoryItem[];
}
