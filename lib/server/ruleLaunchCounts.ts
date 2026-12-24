import { publishedRuleAnalyticsFromDocument } from "../create/publishedRuleAnalytics";
import { prisma } from "./db";
import { placeNamer } from "./ruleCountPlaces";

/** Accounts a cell needs before it is shown. */
export const RULE_COUNT_FOLD_THRESHOLD = 5;

export type RuleCountRow = {
  orgType: string | null;
  place: string | null;
  /** Null for a Rule finished without an account. */
  userId: string | null;
};

export type RuleCountCell = {
  orgType: string | null;
  place: string | null;
  count: number;
  folded: boolean;
};

export type RuleLaunchCounts = {
  finished: number;
  cells: RuleCountCell[];
};

/**
 * Finished-Rule counts by group type and place. A cell from fewer than five
 * accounts is folded so a single group cannot be picked out. Guest Rules are
 * counted but add nothing toward the five: one person can finish any number.
 */
export function aggregateRuleLaunchCounts(
  rows: RuleCountRow[],
): RuleLaunchCounts {
  const nameOf = placeNamer(
    rows.filter((row) => row.userId).map((row) => row.place),
    rows.filter((row) => !row.userId).map((row) => row.place),
  );
  const grouped = new Map<
    string,
    {
      orgType: string | null;
      place: string | null;
      count: number;
      accounts: Set<string>;
    }
  >();
  for (const row of rows) {
    const orgType =
      row.orgType && row.orgType.trim().length > 0 ? row.orgType : null;
    const place = nameOf(row.place);
    const key = `${orgType ?? ""}\u0000${place ?? ""}`;
    const cell = grouped.get(key) ?? {
      orgType,
      place,
      count: 0,
      accounts: new Set(),
    };
    cell.count += 1;
    if (row.userId) cell.accounts.add(row.userId);
    grouped.set(key, cell);
  }

  const shown: RuleCountCell[] = [];
  let foldedCount = 0;
  for (const { orgType, place, count, accounts } of grouped.values()) {
    if (accounts.size < RULE_COUNT_FOLD_THRESHOLD) {
      foldedCount += count;
      continue;
    }
    shown.push({ orgType, place, count, folded: false });
  }
  shown.sort(
    (a, b) =>
      b.count - a.count || (a.orgType ?? "").localeCompare(b.orgType ?? ""),
  );
  if (foldedCount > 0) {
    shown.push({
      orgType: null,
      place: null,
      count: foldedCount,
      folded: true,
    });
  }
  return { finished: rows.length, cells: shown };
}

/**
 * Counts for every reader of the numbers, without sample Rules or copies their
 * owners have not edited.
 *
 * Copies made before `uneditedCopy` existed do not carry it. Of those, only
 * Duplicate can be told apart: it copies the document but not the type and
 * place columns, and every other write fills those from the document. The
 * other old copies look like a Rule their group wrote and are counted.
 */
export async function loadRuleLaunchCounts(): Promise<RuleLaunchCounts> {
  const [rules, blankRules] = await Promise.all([
    prisma.publishedRule.findMany({
      where: { seeded: false, uneditedCopy: false },
      select: {
        id: true,
        userId: true,
        orgType: true,
        communityLocation: true,
      },
    }),
    prisma.publishedRule.findMany({
      where: {
        seeded: false,
        uneditedCopy: false,
        orgType: null,
        communityLocation: null,
      },
      select: { id: true, document: true },
    }),
  ]);
  const duplicateIds = new Set(
    blankRules
      .filter(({ document }) => {
        const { orgType, communityLocation } =
          publishedRuleAnalyticsFromDocument(document);
        return orgType !== null || communityLocation !== null;
      })
      .map((rule) => rule.id),
  );
  return aggregateRuleLaunchCounts(
    rules
      .filter((rule) => !duplicateIds.has(rule.id))
      .map((rule) => ({
        orgType: rule.orgType,
        place: rule.communityLocation,
        userId: rule.userId,
      })),
  );
}
