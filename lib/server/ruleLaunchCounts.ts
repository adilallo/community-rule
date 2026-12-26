import { isOlderDuplicate } from "../create/publishedRuleAnalytics";
import { prisma } from "./db";
import { savedRulePlace } from "./rulePlace";

/** Accounts a cell needs before it is shown. */
export const RULE_COUNT_FOLD_THRESHOLD = 5;

/** A place from the list, words of the person's own, or `null` for no answer. */
export type RuleCountPlace = { id: number; label: string } | "notListed" | null;

export type RuleCountRow = {
  orgType: string | null;
  place: RuleCountPlace;
  /** Null for a Rule finished without an account. */
  userId: string | null;
};

export type RuleCountCell = {
  orgType: string | null;
  place: RuleCountPlace;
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
 * Places join by their number, so two of one name stay apart.
 */
export function aggregateRuleLaunchCounts(
  rows: RuleCountRow[],
): RuleLaunchCounts {
  const grouped = new Map<
    string,
    {
      orgType: string | null;
      place: RuleCountPlace;
      count: number;
      accounts: Set<string>;
    }
  >();
  for (const row of rows) {
    const orgType =
      row.orgType && row.orgType.trim().length > 0 ? row.orgType : null;
    const { place } = row;
    const placeKey = typeof place === "object" ? place?.id : place;
    const key = `${orgType ?? ""}\u0000${placeKey ?? ""}`;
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
 * One label per number: Rules saved under an older list can carry another one.
 * A place the list no longer has goes by the label its Rule kept.
 */
async function currentLabels(ids: number[]): Promise<Map<number, string>> {
  if (ids.length === 0) return new Map();
  const places = await prisma.place.findMany({
    where: { id: { in: ids } },
    select: { id: true, label: true },
  });
  return new Map(places.map((place) => [place.id, place.label]));
}

/**
 * Counts for every reader of the numbers, without sample Rules or copies their
 * owners have not edited.
 *
 * Copies made before `uneditedCopy` existed do not carry it. Of those, only
 * `isOlderDuplicate` can be told apart. The others look like a Rule their group
 * wrote and are counted.
 */
export async function loadRuleLaunchCounts(): Promise<RuleLaunchCounts> {
  const [rules, blankRules] = await Promise.all([
    prisma.publishedRule.findMany({
      where: { seeded: false, uneditedCopy: false, deletingSince: null },
      select: {
        id: true,
        userId: true,
        orgType: true,
        communityLocation: true,
        communityPlace: true,
      },
    }),
    prisma.publishedRule.findMany({
      where: {
        seeded: false,
        uneditedCopy: false,
        deletingSince: null,
        orgType: null,
        communityLocation: null,
      },
      select: {
        id: true,
        orgType: true,
        communityLocation: true,
        document: true,
      },
    }),
  ]);
  const duplicateIds = new Set(
    blankRules.filter(isOlderDuplicate).map((rule) => rule.id),
  );
  const counted = rules
    .filter((rule) => !duplicateIds.has(rule.id))
    .map((rule) => ({ ...rule, picked: savedRulePlace(rule) }));
  const labels = await currentLabels([
    ...new Set(counted.flatMap(({ picked }) => (picked ? [picked.id] : []))),
  ]);
  return aggregateRuleLaunchCounts(
    counted.map(({ orgType, userId, communityLocation, picked }) => ({
      orgType,
      userId,
      place: picked
        ? { id: picked.id, label: labels.get(picked.id) ?? picked.label }
        : communityLocation?.trim()
          ? "notListed"
          : null,
    })),
  );
}
