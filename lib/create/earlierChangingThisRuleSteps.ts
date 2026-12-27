/** What the picked cards settle about a change to the Rule. */
export type FinishedVariant = "noMethod" | "vote" | "noVote" | "either";

export type DecisionStepsTexts = {
  /** The whole library text, as a draft holds it. */
  library: string;
  /** What a finished Rule prints instead. */
  finished: Record<FinishedVariant, string>;
};

const START =
  "A member writes the change as new wording beside the old, with the reason. It goes where every member will see it and is raised at the next meeting, at least 15 days before it is decided.";
const DECIDED =
  "It is then decided as a decision of the whole group, and these fifteen days count as that method’s notice and deadline.";
const END =
  "Each change goes into our records with its date, the old wording and the reason.";

function stepsWithShareAs(share: string): DecisionStepsTexts {
  const vote = `The vote needs ${share}`;
  const either = `Where that method ends in a vote, the vote needs ${share}`;
  return {
    library: `${START} ${DECIDED} ${either} If our Rule names no method for big decisions, the change passes when no active member objects within the fifteen days. ${END}`,
    finished: {
      noMethod: `${START} The change passes when no active member objects within the fifteen days. ${END}`,
      vote: `${START} ${DECIDED} ${vote} ${END}`,
      noVote: `${START} ${DECIDED} ${END}`,
      either: `${START} ${DECIDED} ${either} ${END}`,
    },
  };
}

/**
 * The steps of Changing this Rule as drafts and finished Rules saved them
 * before the library reworded them, newest first. Without them the old library
 * text would count as the community's own words, and a finished Rule would
 * print the note about having no method.
 */
export const EARLIER_CHANGING_THIS_RULE_STEPS: readonly DecisionStepsTexts[] = [
  stepsWithShareAs(
    "at least three quarters of the active members who vote. At least half of active members must take part in that vote, and at least two when we have that many. In a group of more than a hundred, a tenth is enough. A method that sets its own turnout keeps it.",
  ),
  stepsWithShareAs(
    "at least our supermajority share of the active members who vote.",
  ),
];
