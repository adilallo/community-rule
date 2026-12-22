import jobsFile from "../../data/create/customRule/_jobs.json";

/**
 * Decision checklist ids (messages) → engine job ids.
 * `covers` on a card adds extra jobs beyond the card’s own `job`.
 */
export const DECISION_CHECKLIST_JOB: Record<string, string> = {
  everyday: "everyday",
  big: "big",
  amend: "rule-change",
  emergency: "emergency",
  finances: "money",
  spending: "spending",
  roles: "roles",
};

type DecisionJobsFile = {
  covers?: Record<string, string[]>;
  decks?: {
    decisionApproaches?: {
      cards?: Record<string, { job?: string }>;
    };
  };
};

function decisionCards(): Record<string, { job?: string }> {
  return (
    (jobsFile as DecisionJobsFile).decks?.decisionApproaches?.cards ?? {}
  );
}

function extraCovers(): Record<string, string[]> {
  return (jobsFile as DecisionJobsFile).covers ?? {};
}

/** Engine jobs covered by the picked decision cards (own job + `covers`). */
export function jobsCoveredByDecisionCards(
  cardIds: readonly string[],
): Set<string> {
  const cards = decisionCards();
  const covers = extraCovers();
  const jobs = new Set<string>();
  for (const id of cardIds) {
    const job = cards[id]?.job;
    if (typeof job === "string" && job.length > 0) jobs.add(job);
    const extras = covers[id];
    if (!Array.isArray(extras)) continue;
    for (const extra of extras) {
      if (typeof extra === "string" && extra.length > 0) jobs.add(extra);
    }
  }
  return jobs;
}

/** Checklist item ids ticked because a picked card covers that job. */
export function decisionChecklistCheckedIds(
  cardIds: readonly string[],
): string[] {
  const jobs = jobsCoveredByDecisionCards(cardIds);
  return Object.entries(DECISION_CHECKLIST_JOB)
    .filter(([, job]) => jobs.has(job))
    .map(([id]) => id);
}

export function decisionChecklistHasUntickedJob(
  cardIds: readonly string[],
): boolean {
  const jobs = jobsCoveredByDecisionCards(cardIds);
  return Object.values(DECISION_CHECKLIST_JOB).some((job) => !jobs.has(job));
}
