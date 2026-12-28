import { createKeptPart } from "../../../../../lib/keptPart";

export const SEASONS = 6;

/** A number is a step of the zine's own plan, words are a step a group wrote. */
export type Step = number | string;

export interface Stair {
  /** In the order they are taken. Only the first six stand on the stair. */
  plan: readonly Step[];
  /** How many steps are taken, this season's among them. */
  taken: number;
  /** The season the group is in, from 0. */
  season: number;
  /** "Check it on", one for each season. */
  checks: readonly string[];
}

const OWN_PLAN = Array.from({ length: SEASONS }, (_, step) => step);

const START: Stair = {
  plan: OWN_PLAN,
  taken: 1,
  season: 0,
  checks: OWN_PLAN.map(() => ""),
};

const isSeason = (stored: unknown): stored is number =>
  Number.isInteger(stored) &&
  (stored as number) >= 0 &&
  (stored as number) < SEASONS;

export function readStair(stored: unknown): Stair | null {
  if (!stored || typeof stored !== "object") return null;
  const { plan, taken, season, checks } = stored as Record<string, unknown>;
  if (!Array.isArray(plan) || !Array.isArray(checks)) return null;
  if (!isSeason(season)) return null;
  if (taken !== season && taken !== season + 1) return null;

  const steps = plan.filter(
    (step, index): step is Step =>
      (isSeason(step) || (typeof step === "string" && step !== "")) &&
      plan.indexOf(step) === index,
  );
  if (!OWN_PLAN.every((step) => steps.includes(step))) return null;
  return {
    plan: steps,
    taken,
    season,
    checks: OWN_PLAN.map((index) => {
      const check: unknown = checks[index];
      return typeof check === "string" ? check : "";
    }),
  };
}

export const stair = createKeptPart<Stair>({
  key: "zine-010-stair",
  empty: START,
  read: readStair,
});

/** One season takes one step. */
export const isFull = ({ taken, season }: Stair) => taken > season;

const putNow = (now: Stair, step: Step): Stair => {
  const others = now.plan.filter((other) => other !== step);
  return {
    ...now,
    plan: [...others.slice(0, now.season), step, ...others.slice(now.season)],
    taken: now.season + 1,
  };
};

/** Takes a step this season, also one that is not on the stair yet. */
export const takeStep = (now: Stair, step: Step): Stair =>
  isFull(now) ? now : putNow(now, step);

export const waitASeason = (now: Stair): Stair =>
  isFull(now) && now.season < SEASONS - 1
    ? { ...now, season: now.season + 1 }
    : now;

/** Undoes the last move, a step taken or a season waited. */
export function takeItBack(now: Stair): Stair {
  if (!isFull(now)) {
    return now.season ? { ...now, season: now.season - 1 } : now;
  }
  const last = now.plan[now.season];
  return {
    ...now,
    plan:
      typeof last === "string"
        ? now.plan.filter((step) => step !== last)
        : now.plan,
    taken: now.season,
  };
}

export const writeCheck = (
  now: Stair,
  season: number,
  text: string,
): Stair => ({
  ...now,
  checks: now.checks.map((check, index) => (index === season ? text : check)),
});
