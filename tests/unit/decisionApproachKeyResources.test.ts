import { describe, expect, it } from "vitest";
import {
  decisionApproachScopeForPublish,
  withDecisionApproachKeyResourceScopes,
  withoutDecisionApproachKeyResourceLabels,
} from "../../lib/create/decisionApproachKeyResources";

const SHARED_SCOPES = [
  "Everyday decisions",
  "Big decisions",
  "Changing this Rule",
  "Emergencies",
  "Shared money",
  "Spending",
  "Roles and working groups",
  "Projects",
  "Asking someone to leave",
];

describe("the scopes a decision card offers", () => {
  it("are the shared ones, then the card's own, each of them once", () => {
    expect(
      withDecisionApproachKeyResourceScopes([
        "Tool library",
        "Big decisions",
        "Money",
      ]),
    ).toEqual([...SHARED_SCOPES, "Tool library", "Money"]);
  });

  it("keeps a name only an older Rule uses", () => {
    expect(
      withoutDecisionApproachKeyResourceLabels([
        "Changing the Rule",
        "Money",
        "Shared money",
        "Projects",
      ]),
    ).toEqual(["Changing the Rule", "Money", "Projects"]);
  });
});

describe("the scope a decision card prints", () => {
  const print = (ticked: string[]) =>
    decisionApproachScopeForPublish(
      ["Daily Operations", "Minor Expenditures"],
      ticked,
    );

  it("is the card's own scopes and any name from the old checklist", () => {
    expect(print([])).toEqual(["Daily Operations", "Minor Expenditures"]);
    expect(print(["Shared money"])).toEqual([
      "Daily Operations",
      "Minor Expenditures",
      "Shared money",
    ]);
  });

  it("is only what is ticked once one of the card's scopes is", () => {
    expect(print(["Daily Operations", "Shared money"])).toEqual([
      "Daily Operations",
      "Shared money",
    ]);
    expect(print(["Changing the Rule"])).toEqual(["Changing the Rule"]);
  });

  it("keeps the order the scopes are listed in on final review", () => {
    expect(print(["Big decisions", "Policies"])).toEqual([
      "Big decisions",
      "Policies",
    ]);
  });
});
