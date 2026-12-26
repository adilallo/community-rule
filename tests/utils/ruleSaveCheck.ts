import type { CheckRuleBeforeSave } from "../../app/(app)/create/hooks/useReopenedRuleEdit";

/** The Rule still says what the changes were started from. */
export const ruleIsUnchanged: CheckRuleBeforeSave = async ({
  startedFrom = "",
}) => ({ outcome: "maySave", version: startedFrom });

/** An earlier save of the same answers got through. */
export const ruleHasTheseAnswers: CheckRuleBeforeSave = async ({
  sending,
}) => ({ outcome: "maySave", version: sending });
