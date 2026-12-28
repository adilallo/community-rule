import { describe, expect, it } from "vitest";
import {
  SEASONS,
  isFull,
  readStair,
  stair,
  takeItBack,
  takeStep,
  waitASeason,
  writeCheck,
  type Stair,
} from "../../app/(marketing)/blog/not-all-at-once/_components/stair";

const START = stair.getServerSnapshot().value;

describe("the stair of zine 010", () => {
  it("starts with the first step taken in the first season", () => {
    expect(START).toMatchObject({ taken: 1, season: 0 });
    expect(isFull(START)).toBe(true);
  });

  it("takes one step a season", () => {
    expect(takeStep(START, 3)).toBe(START);
    const next = takeStep(waitASeason(START), 3);
    expect(next).toMatchObject({ taken: 2, season: 1 });
    expect(next.plan).toEqual([0, 3, 1, 2, 4, 5]);
  });

  it("does not wait a second season without a step, or past the last", () => {
    const waited = waitASeason(START);
    expect(waitASeason(waited)).toBe(waited);
    let now: Stair = START;
    for (let season = 1; season < SEASONS; season++)
      now = takeStep(waitASeason(now), season);
    expect(now).toMatchObject({ taken: SEASONS, season: SEASONS - 1 });
    expect(waitASeason(now)).toBe(now);
  });

  it("puts a group's own step on the stair and takes it off again", () => {
    const waited = waitASeason(START);
    const own = takeStep(waited, "Buy a kettle");
    expect(own.plan).toEqual([0, "Buy a kettle", 1, 2, 3, 4, 5]);
    expect(takeItBack(own)).toEqual(waited);
  });

  it("undoes the moves one by one, down to an empty stair", () => {
    const waited = waitASeason(START);
    expect(takeItBack(waited)).toEqual(START);
    const empty = takeItBack(START);
    expect(empty).toMatchObject({ taken: 0, season: 0 });
    expect(takeItBack(empty)).toBe(empty);
  });

  it("reads back what it kept", () => {
    const kept = writeCheck(
      takeStep(waitASeason(START), "Buy a kettle"),
      1,
      "1 June",
    );
    expect(readStair(JSON.parse(JSON.stringify(kept)))).toEqual(kept);
  });

  it.each([
    ["nothing", null],
    ["a word", "stair"],
    ["a season too many", { ...START, season: SEASONS, taken: SEASONS }],
    ["two steps in a season", { ...START, taken: 2 }],
    ["a step lost", { ...START, plan: [0, 1, 2, 3, 4] }],
    ["no checks", { ...START, checks: undefined }],
  ])("does not trust %s", (_, stored) => {
    expect(readStair(stored)).toBeNull();
  });

  it("drops a step that stands twice and a check that is no text", () => {
    const read = readStair({
      ...START,
      plan: [0, 0, 1, 2, 3, 4, 5, ""],
      checks: ["May", 7],
    });
    expect(read?.plan).toEqual(START.plan);
    expect(read?.checks).toEqual(["May", "", "", "", "", ""]);
  });
});
