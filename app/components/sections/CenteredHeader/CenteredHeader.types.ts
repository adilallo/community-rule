export type CenteredHeaderIcon = "arrow" | "ring";

export type CenteredHeaderSegment =
  | { type: "word"; text: string }
  | { type: "icon"; icon: CenteredHeaderIcon };

export interface CenteredHeaderViewProps {
  accessibleName: string;
  segments: CenteredHeaderSegment[];
  subhead: string;
  credit: string;
}
