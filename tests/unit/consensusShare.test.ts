import { describe, it, expect } from "vitest";
import {
  CONSENSUS_STOPS,
  arcPosition,
  consensusSentence,
  nearestStop,
  nextStop,
  objectionsThatStop,
  stepsWithShare,
  yesVotesNeeded,
} from "../../lib/create/consensusShare";
import decisions from "../../messages/en/create/customRule/decisionApproaches.json";

describe("consensusSentence", () => {
  it.each([
    [0, "No number set. It depends on how each decision is made."],
    [51, "More than half of the active members who vote"],
    [67, "At least two thirds of the active members who vote"],
    [72, "At least 72 percent of the active members who vote"],
    [75, "At least three quarters of the active members who vote"],
    [100, "All of the active members who vote"],
  ])("writes %i in words", (level, sentence) => {
    expect(consensusSentence(level)).toBe(sentence);
  });

  it("counts silence as a yes where the card does", () => {
    expect(consensusSentence(67, true)).toBe(
      "At least two thirds of the members we ask. Saying nothing counts as a yes.",
    );
  });
});

describe("stepsWithShare", () => {
  const steps = (id: string) =>
    decisions.methods.find((method) => method.id === id)!.sections
      .stepByStepInstructions;
  const level = (id: string) => {
    const { sections } = decisions.methods.find((method) => method.id === id)!;
    return (sections as { consensusLevel?: number }).consensusLevel ?? 75;
  };

  const moveOwnShare = (id: string, to: number) =>
    stepsWithShare(steps(id), level(id), to, {
      level: level(id),
      steps: [steps(id)],
    });

  it.each<[string, string[]]>([
    [
      "modified-consensus",
      ["at least 80 percent of the active members who vote"],
    ],
    ["emergency-decisions", ["at least 80 percent of the active members who"]],
    ["changing-this-rule", ["at least 80 percent of the active members who"]],
    ["supermajority-rule", ["at least 80 percent of the active members who"]],
    ["closing-the-group", ["at least 80 percent of the active members who"]],
    [
      "weighted-voting",
      [
        "at least 80 percent of the weight cast, as long as members who hold",
        "at least three quarters of the weight cast.",
        "at least three quarters of the members who vote",
      ],
    ],
    [
      "token-votes-for-everyday-decisions",
      [
        "passes if at least 80 percent of the votes cast say yes. At least a quarter",
      ],
    ],
    ["general-meeting", ["at least 80 percent of the active members who vote"]],
    [
      "majority-rule",
      [
        "at least 80 percent of the votes cast",
        "none gets at least 80 percent, the two",
      ],
    ],
    [
      "petition-and-referendum",
      [
        "at least 80 percent of the votes cast",
        "at least three quarters of the active members who vote",
      ],
    ],
    ["liquid-democracy", ["at least 80 percent of the votes"]],
    [
      "ranked-choice-voting",
      ["at least 80 percent, it wins", "at least 80 percent of the ballots"],
    ],
    [
      "continuous-voting",
      ["at least 80 percent of active members", "at least 80 percent of all"],
    ],
    ["formal-motions", ["at least 80 percent of the votes cast"]],
  ])("moves only the card's own share in %s", (id, expected) => {
    const moved = moveOwnShare(id, 80);
    for (const words of expected) expect(moved).toContain(words);
    expect(moved).not.toContain("more than half");
  });

  it("moves the tokens but not the members in a big token vote", () => {
    expect(moveOwnShare("token-votes-for-big-decisions", 80)).toContain(
      "at least 80 percent of the token votes cast and more than half of the members who vote",
    );
  });

  it("changes no steps of a card that names no share at its level", () => {
    const changed = decisions.methods
      .filter(({ id }) => moveOwnShare(id, 80) !== steps(id))
      .map((method) => method.id);
    expect(changed.sort()).toEqual([
      "changing-this-rule",
      "closing-the-group",
      "continuous-voting",
      "emergency-decisions",
      "formal-motions",
      "general-meeting",
      "liquid-democracy",
      "majority-rule",
      "modified-consensus",
      "petition-and-referendum",
      "ranked-choice-voting",
      "supermajority-rule",
      "token-votes-for-big-decisions",
      "token-votes-for-everyday-decisions",
      "weighted-voting",
    ]);
  });

  it("leaves steps alone when the level has not moved or was never set", () => {
    const words = "It passes with more than half of the votes.";
    const library = { level: 51, steps: [words] };
    expect(stepsWithShare(words, 51, 51, library)).toBe(words);
    expect(stepsWithShare(words, 0, 75, library)).toBe(words);
  });

  it("follows a reworded sentence on every card with one question", () => {
    const followed = decisions.methods
      .filter(({ id }) => {
        const share = "at least three quarters of the votes";
        const reworded = `We talk first, and then ${share} settle it.`;
        const library = { level: level(id), steps: [steps(id)] };
        const moved = stepsWithShare(reworded, 75, 60, library);
        if (moved === reworded) return false;
        expect(moved).toBe(reworded.replace("three quarters", "60 percent"));
        return true;
      })
      .map(({ id }) => id);
    expect(followed.sort()).toEqual([
      "changing-this-rule",
      "closing-the-group",
      "continuous-voting",
      "emergency-decisions",
      "formal-motions",
      "general-meeting",
      "liquid-democracy",
      "majority-rule",
      "modified-consensus",
      "ranked-choice-voting",
      "supermajority-rule",
      "token-votes-for-everyday-decisions",
    ]);
  });

  it("finds the library's sentence among the community's own words", () => {
    const library = {
      level: 51,
      steps: ["We talk first. It passes with more than half of the votes."],
    };
    const around = (sentence: string) =>
      `Bring $1.50 for tea!\r\n\r\nHow we vote\n${sentence}  Three quarters of us bring snacks.`;
    expect(
      stepsWithShare(
        around("It passes  with at least three quarters of the votes."),
        75,
        60,
        library,
      ),
    ).toBe(around("It passes with at least 60 percent of the votes."));
    const reworded = around("We say yes at three quarters of the votes.");
    expect(stepsWithShare(reworded, 75, 60, library)).toBe(reworded);
  });
});

describe("the example", () => {
  it.each([
    [51, 7, 6],
    [67, 8, 5],
    [72, 9, 4],
    [75, 9, 4],
    [80, 10, 3],
    [100, 12, 1],
  ])("at %i needs %i yes votes of 12", (level, needed, objections) => {
    expect(yesVotesNeeded(level, 12)).toBe(needed);
    expect(objectionsThatStop(level, 12)).toBe(objections);
  });

  it("asks two of three for two thirds, and two of two for more than half", () => {
    expect(yesVotesNeeded(67, 3)).toBe(2);
    expect(yesVotesNeeded(51, 2)).toBe(2);
  });
});

describe("the stops", () => {
  it("steps past a share between two stops to its neighbor", () => {
    expect(nextStop(72, 1)).toBe(75);
    expect(nextStop(72, -1)).toBe(70);
    expect(nextStop(100, 1)).toBe(100);
    expect(nextStop(51, -1)).toBe(51);
    expect(nextStop(0, 1)).toBe(51);
    expect(nextStop(0, -1)).toBe(0);
  });

  it("puts every stop at its own place on the arc", () => {
    expect(arcPosition(51)).toBe(0.51);
    expect(arcPosition(100)).toBe(1);
    for (const stop of CONSENSUS_STOPS)
      expect(nearestStop(arcPosition(stop))).toBe(stop);
  });
});
