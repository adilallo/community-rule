import type { PrismaClient } from "@prisma/client";
import { logger } from "../logger";
import type { DeletedRuleCopiesResult } from "./deletedRuleSender";

const SCOPE = "deletedRuleCopies";
const DAY_MS = 24 * 60 * 60 * 1000;
const RULE_IDS_IN_REPORT = 20;

/** Why people wait. See ops-runbook.md §9.1 for what to do about each. */
type Kind =
  | "notTriedYet"
  | "pdfFailing"
  | "refused"
  | "mailFailing"
  | "unanswered";

type Group = {
  /** `null` for the sum of all. */
  kind: Kind | null;
  rules: number;
  people: number;
  since: Date | null;
  ruleIds: string[] | null;
  pdfTries: number | null;
};

function needsAttention(
  groups: Group[],
  { stopped, errors }: DeletedRuleCopiesResult,
): boolean {
  if (errors > 0) return true;
  if (stopped === "mailDown" || stopped === "mailFailing") return true;
  const dayAgo = Date.now() - DAY_MS;
  return groups.some(({ kind, since, pdfTries }) => {
    // A refused address ends by itself after 30 days.
    if (!kind || kind === "refused") return false;
    if (kind === "pdfFailing" && (pdfTries ?? 0) > 1) return true;
    return since !== null && since.getTime() < dayAgo;
  });
}

/**
 * Logs one line on the people who still wait for the PDF of a deleted Rule,
 * with ids and never an address or a name. True when somebody should look.
 */
export async function reportWaiting(
  db: PrismaClient,
  result: DeletedRuleCopiesResult,
): Promise<boolean> {
  const groups = await db.$queryRaw<Group[]>`
    WITH waiting AS (
      SELECT rule."id" AS "ruleId", person."id" AS "personId",
        rule."deletingSince" AS since, copy."pdfTries",
        CASE
          WHEN copy."pdf" IS NULL AND copy."pdfTries" > 0 THEN 'pdfFailing'
          WHEN person."copyRefusedSince" IS NOT NULL THEN 'refused'
          WHEN person."copyFailure" = 'unanswered' THEN 'unanswered'
          WHEN person."copyTries" > 0 THEN 'mailFailing'
          ELSE 'notTriedYet'
        END AS kind
      FROM "PublishedRule" AS rule
      LEFT JOIN "DeletedRuleCopy" AS copy ON copy."ruleId" = rule."id"
      LEFT JOIN "RuleStakeholder" AS person ON person."ruleId" = rule."id"
      WHERE rule."deletingSince" IS NOT NULL
    )
    SELECT kind,
      count(DISTINCT "ruleId")::int AS rules,
      count("personId")::int AS people,
      min(since) AS since,
      (array_agg(DISTINCT "ruleId"))[1:${RULE_IDS_IN_REPORT}::int] AS "ruleIds",
      max("pdfTries") AS "pdfTries"
    FROM waiting GROUP BY GROUPING SETS ((), (kind))`;
  const total = groups.find((group) => group.kind === null);
  const waitingRules = total?.rules ?? 0;
  const attention = needsAttention(groups, result);
  if (waitingRules === 0 && result.gaveUp === 0 && !attention) return false;

  const kinds = groups.filter((group) => group.kind !== null);
  // As text: the console leaves out what is nested this deep.
  const line = JSON.stringify({
    scope: SCOPE,
    message: "People wait for the PDF of a deleted Rule",
    waitingRules,
    waitingPeople: total?.people ?? 0,
    oldest: total?.since ?? null,
    kinds: Object.fromEntries(
      kinds.map(({ kind, rules, people, since, ruleIds }) => [
        kind,
        { rules, people, oldest: since, ruleIds },
      ]),
    ),
    ...result,
  });
  if (attention) logger.error(line);
  else logger.warn(line);
  return attention;
}
