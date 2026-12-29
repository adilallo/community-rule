export const FOUR_QUESTION_TONE_OPTIONS = [
  "yellow",
  "teal",
  "lavender",
  "red",
] as const;

export type FourQuestionTone = (typeof FOUR_QUESTION_TONE_OPTIONS)[number];

export type FourQuestionCard = {
  tone: FourQuestionTone;
  /** In parts, because where the line may break depends on the width. */
  question: string[];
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

export interface QuestionPartProps {
  part: string;
  index: number;
  /** Index of the question's last part. */
  last: number;
}

export interface FourQuestionsProps {
  /** `false` leaves out the three figures, which Press holds until they are counted. */
  hasStats?: boolean;
}
