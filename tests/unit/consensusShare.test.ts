import { describe, it, expect } from "vitest";
import {
  CONSENSUS_STOPS,
  arcPosition,
  defaultConsensusWords,
  nearestStop,
  nextStop,
  objectionsThatStop,
  readShare,
  stepsWithShare,
  wordsWithShare,
  yesVotesNeeded,
} from "../../lib/create/consensusShare";
import decisions from "../../messages/en/create/customRule/decisionApproaches.json";

describe("readShare", () => {
  it.each([
    ["At least three quarters of the active members who vote", 75],
    ["At least three quarters of those who vote", 75],
    ["at least 72 percent of members", 72],
    ["72% of us", 72],
    ["72 per cent of us", 72],
    ["66.6% of us", 67],
    ["Seventy-two percent of us", 72],
    ["Two thirds of members", 67],
    ["two-thirds", 67],
    ["2/3 of members", 67],
    ["⅔ of members", 67],
    ["two out of three members", 67],
    ["9 out of 12 members", 75],
    ["three fourths of members", 75],
    ["four fifths of members", 80],
    ["A two-thirds majority", 67],
    ["a 60 percent vote of members", 60],
    ["at least two thirds vote yes", 67],
    ["More than half of us", 51],
    ["over half the members", 51],
    ["more than 50% of us", 51],
    ["50.1 percent of us", 51],
    ["half plus one", 51],
    ["50% + 1", 51],
    ["a simple majority", 51],
    ["A majority of all active members", 51],
    ["by majority vote", 51],
    ["a majority of two thirds", 67],
    ["All of the active members who vote", 100],
    ["All active members", 100],
    ["All who vote", 100],
    ["It passes when everyone agrees", 100],
    ["Everyone has to agree", 100],
    ["Every active member. Silence counts as consent.", 100],
    ["A unanimous vote", 100],
    ["We decide unanimously.", 100],
    ["100 percent", 100],
    ["Everyone can vote. At least 80 percent must agree.", 80],
    ["We tell everyone, and two thirds must agree.", 67],
    ["It fails with less than half. It passes with two thirds.", 67],
    ["no less than two thirds of us", 67],
    ["Talk for three quarters of an hour, then two thirds decide.", 67],
    ["Costs rose 250 percent. Two thirds decide.", 67],
  ])("reads the first share in “%s”", (words, level) => {
    expect(readShare(words)).toEqual({ kind: "share", level });
  });

  it.each([
    "Half of the members",
    "50 percent of us",
    "at least a quarter of members",
    "one third of us",
    "1/3 of us",
    "Half of us take part and two thirds agree",
  ])("does not take “%s” as a level", (words) => {
    expect(readShare(words)).toEqual({ kind: "tooLow" });
  });

  it.each([
    "",
    "We talk until it feels right.",
    "A supermajority",
    "a super majority",
    "A third person joins the meeting",
    "Everyone can come",
    "Meet on 3/4/2027",
    "It takes half an hour",
    "It takes 12 people",
  ])("finds no share in “%s”", (words) => {
    expect(readShare(words)).toEqual({ kind: "none" });
  });

  it("knows the words for no set share", () => {
    expect(readShare(" no set share ")).toEqual({ kind: "noSetShare" });
  });
});

describe("wordsWithShare", () => {
  it.each([
    [0, "No set share"],
    [51, "More than half of the active members who vote"],
    [67, "At least two thirds of the active members who vote"],
    [72, "At least 72 percent of the active members who vote"],
    [75, "At least three quarters of the active members who vote"],
    [100, "All of the active members who vote"],
  ])("writes and reads back %i", (level, words) => {
    expect(defaultConsensusWords(level)).toBe(words);
    const reading = readShare(words);
    expect(reading).toEqual(
      level === 0 ? { kind: "noSetShare" } : { kind: "share", level },
    );
    for (const stop of CONSENSUS_STOPS) {
      const moved = wordsWithShare(words, stop);
      expect(readShare(moved)).toEqual({ kind: "share", level: stop });
      expect(moved).toBe(stop === level ? words : defaultConsensusWords(stop));
    }
  });

  it.each<[string, number, string]>([
    [
      "Two thirds of members, counted by hand.",
      80,
      "80 percent of members, counted by hand.",
    ],
    ["More than two thirds of us", 80, "More than 80 percent of us"],
    ["72% of us agree", 80, "80% of us agree"],
    ["72% of us agree", 75, "Three quarters of us agree"],
    ["We need 72% of us", 67, "We need two thirds of us"],
    ["at least 72% of us", 51, "more than half of us"],
    ["At least 72% must agree", 100, "100% must agree"],
    ["More than half the members", 67, "At least two thirds of the members"],
    ["more than half the members", 100, "all of the members"],
    ["Needs a two-thirds majority.", 80, "Needs an 80 percent majority."],
    ["Needs a two-thirds majority.", 51, "Needs a majority."],
    ["Needs a two-thirds majority.", 100, "Needs a unanimous vote."],
    ["Needs at least a two-thirds vote.", 51, "Needs a majority vote."],
    ["Decided by majority vote.", 75, "Decided by three-quarters vote."],
    ["A majority of us", 75, "At least three quarters of us"],
    ["A unanimous vote", 85, "An 85 percent vote"],
    ["We decide unanimously.", 67, "We decide by a two-thirds majority."],
    ["Everyone who votes", 75, "At least three quarters of everyone who votes"],
    [
      "Every active member. Silence counts as consent.",
      75,
      "At least three quarters of active members. Silence counts as consent.",
    ],
    [
      "It passes when every member agrees.",
      67,
      "It passes when at least two thirds of members agree.",
    ],
    ["All who vote", 60, "At least 60 percent of those who vote"],
    ["Half of the members", 67, "At least two thirds of the members"],
    [
      "Two thirds agree, or three quarters by post.",
      80,
      "80 percent agree, or three quarters by post.",
    ],
    [
      "We talk it over.",
      67,
      "We talk it over. At least two thirds of the active members who vote.",
    ],
    ["", 67, "At least two thirds of the active members who vote"],
  ])("moves “%s” to %i", (words, level, moved) => {
    expect(wordsWithShare(words, level)).toBe(moved);
  });

  it("keeps the words exactly when the share is already there", () => {
    const words = "  Two-thirds\nof  members ";
    expect(wordsWithShare(words, 67)).toBe(words);
  });

  it("keeps line breaks and spaces around the share", () => {
    expect(wordsWithShare("We vote.\n\n72 percent\tof us\n", 75)).toBe(
      "We vote.\n\nThree quarters\tof us\n",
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
        "at least 80 percent of the weight cast, if holders of half of all weight",
        "at least three quarters of the weight cast",
        "at least three quarters of the members who vote",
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
    const moved = stepsWithShare(steps(id), level(id), 80);
    for (const words of expected) expect(moved).toContain(words);
    expect(moved).not.toContain("more than half");
  });

  it("changes no steps of a card that names no share at its level", () => {
    const changed = decisions.methods
      .filter((method) => {
        const own = level(method.id);
        return stepsWithShare(steps(method.id), own, 80) !== steps(method.id);
      })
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
      "weighted-voting",
    ]);
  });

  it("leaves steps alone when the level has not moved or was never set", () => {
    const words = "It passes with more than half of the votes.";
    expect(stepsWithShare(words, 51, 51)).toBe(words);
    expect(stepsWithShare(words, 0, 75)).toBe(words);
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
    expect(arcPosition(51)).toBe(0);
    expect(arcPosition(100)).toBe(1);
    for (const stop of CONSENSUS_STOPS)
      expect(nearestStop(arcPosition(stop))).toBe(stop);
  });
});
