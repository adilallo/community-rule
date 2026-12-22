import { describe, expect, it } from "vitest";
import {
  decisionChecklistCheckedIds,
  decisionChecklistHasUntickedJob,
} from "../../lib/create/decisionJobCoverage";
import { isFinalReviewContinueBlocked } from "../../app/(app)/create/utils/createFlowFooterLabels";

describe("decisionJobCoverage", () => {
  it("does not tick Changing this Rule until a covering card is picked", () => {
    expect(decisionChecklistCheckedIds([])).not.toContain("amend");
    expect(decisionChecklistHasUntickedJob([])).toBe(true);
  });

  it("ticks Changing this Rule from that card and unticks when it is removed", () => {
    expect(decisionChecklistCheckedIds(["changing-this-rule"])).toContain(
      "amend",
    );
    expect(decisionChecklistCheckedIds([])).not.toContain("amend");
  });

  it("ticks money and spending from Annual budget covers", () => {
    const ids = decisionChecklistCheckedIds(["annual-budget"]);
    expect(ids).toEqual(expect.arrayContaining(["finances", "spending"]));
  });

  it("does not block Continue on the missing-jobs flag", () => {
    expect(
      isFinalReviewContinueBlocked({
        title: "Oak Park Commons",
        selectedCommunicationMethodIds: ["signal"],
        selectedMembershipMethodIds: ["open-admission"],
        selectedDecisionApproachIds: ["lazy-consensus"],
        selectedConflictManagementIds: ["conflict-ladder"],
        communicationMethodDetailsById: {
          signal: {
            corePrinciple: "a",
            logisticsAdmin: "b",
            codeOfConduct: "c",
          },
        },
        membershipMethodDetailsById: {
          "open-admission": {
            eligibility: "a",
            joiningProcess: "b",
            expectations: "c",
          },
        },
        decisionApproachDetailsById: {
          "lazy-consensus": {
            corePrinciple: "a",
            applicableScope: [],
            selectedApplicableScope: [],
            stepByStepInstructions: "b",
            objectionsDeadlocks: "c",
          },
        },
        conflictManagementDetailsById: {
          "conflict-ladder": {
            corePrinciple: "a",
            applicableScope: [],
            selectedApplicableScope: [],
            processProtocol: "b",
            restorationFallbacks: "c",
          },
        },
      }),
    ).toBe(false);
  });
});
