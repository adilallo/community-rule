export const FOUR_QUESTION_TONE_OPTIONS = [
  "yellow",
  "teal",
  "lavender",
  "red",
] as const;

export type FourQuestionTone = (typeof FOUR_QUESTION_TONE_OPTIONS)[number];

export type FourQuestionCard = {
  tone: FourQuestionTone;
  question: string;
  line: string;
};

export type FourQuestionStat = {
  value: string;
  line: string;
};

export interface FourQuestionsViewProps {
  heading: string;
  cards: FourQuestionCard[];
  wishHeading: string;
  wishParagraphs: string[];
  statsHeading: string;
  statsSource: string;
  /** Empty hides the figures with their heading. */
  stats: FourQuestionStat[];
}

export interface FourQuestionsProps {
  /** `false` leaves out the three figures, which Press holds until they are counted. */
  hasStats?: boolean;
}
