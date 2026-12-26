import { describe, expect, it } from "vitest";
import type { CustomMethodCardFieldBlock } from "../../lib/create/customMethodCardFieldBlocks";
import {
  methodCardFirstSentence,
  methodCardPartLine,
} from "../../lib/create/methodCardPartRows";
import {
  openMethodCardWorkingCopy,
  type MethodCardWorkingCopy,
} from "../../lib/create/methodCardWorkingCopy";
import words from "../../messages/en/create/customRule/cardDialog.json";

function lineOf(
  group: "decisionApproaches" | "conflictManagement",
  cardId: string,
  partId: string,
  details: Record<string, unknown>,
): string {
  const copy = openMethodCardWorkingCopy({}, group, cardId);
  return methodCardPartLine(
    {
      ...copy,
      details: { ...copy.details, ...details },
    } as MethodCardWorkingCopy,
    partId,
    words,
  );
}

describe("the scope row", () => {
  const scopes = (...selectedApplicableScope: string[]) =>
    lineOf("decisionApproaches", "consensus", "applicableScope", {
      selectedApplicableScope,
    });

  it.each([
    [[], ""],
    [["Everyday decisions"], "Everyday decisions"],
    [
      ["Changing this Rule", "Big decisions"],
      "Changing this Rule and big decisions",
    ],
    [
      ["Everyday decisions", "When to ask first", "Small spending"],
      "Everyday decisions, when to ask first and small spending",
    ],
  ])("reads %j as one phrase", (selected, phrase) => {
    expect(scopes(...selected)).toBe(phrase);
  });

  it("keeps the capital of a scope the community typed", () => {
    expect(scopes("Projects", "Tern Street shed", "Emergencies")).toBe(
      "Projects, Tern Street shed and emergencies",
    );
  });

  it("reads the same on a conflict agreement", () => {
    expect(
      lineOf("conflictManagement", "mediation", "applicableScope", {
        selectedApplicableScope: ["Harassment or stalking", "Property damage"],
      }),
    ).toBe("Harassment or stalking and property damage");
  });
});

describe("the consensus row", () => {
  const level = (cardId: string, consensusLevel?: number) =>
    lineOf("decisionApproaches", cardId, "consensusLevel", { consensusLevel });

  it.each([
    [51, "More than half of the active members who vote must say yes"],
    [75, "At least three quarters of the active members who vote must say yes"],
    [80, "At least 80 percent of the active members who vote must say yes"],
    [100, "All of the active members who vote must say yes"],
    [0, "No number set. It depends on how each decision is made."],
    [40, "40%"],
  ])("says who must say yes at %i", (share, line) => {
    expect(level("consensus", share)).toBe(line);
  });

  it("says that nothing said counts, where it does", () => {
    expect(level("lazy-consensus", 100)).toBe(
      "Every active member. Saying nothing counts as consent.",
    );
    expect(level("lazy-consensus", 80)).toBe(
      "At least 80 percent of the members we ask. Saying nothing counts as a yes.",
    );
  });
});

describe("the start of an agreement nobody summed up", () => {
  const text = (
    id: string,
    placeholderText: string,
  ): CustomMethodCardFieldBlock => ({
    kind: "text",
    id,
    blockTitle: "",
    placeholderText,
  });

  it.each<[CustomMethodCardFieldBlock[], string]>([
    [[], ""],
    [[text("a", "")], ""],
    [
      [text("a", "Food costs $1.50 a head. We share it.")],
      "Food costs $1.50 a head.",
    ],
    [[text("a", "Who locks up\nThe last to leave.")], "Who locks up"],
    [[text("a", " "), text("b", "Ask first! Then act.")], "Ask first!"],
    [
      [
        {
          kind: "badges",
          id: "a",
          blockTitle: "",
          options: ["Tea", "Soup"],
        },
      ],
      "Tea, Soup",
    ],
  ])("of %j is %j", (addedParts, sentence) => {
    for (const group of ["communication", "decisionApproaches"] as const) {
      expect(
        methodCardFirstSentence(
          {
            ...openMethodCardWorkingCopy({}, group, "own-agreement"),
            addedParts,
          },
          words,
        ),
      ).toBe(sentence);
    }
  });
});
