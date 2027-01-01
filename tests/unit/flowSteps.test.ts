import { describe, it, expect } from "vitest";
import {
  FIRST_STEP,
  FLOW_STEP_ORDER,
  buildTemplateReviewHref,
  getNextStep,
  getPreviousStep,
  isValidStep,
  resumeCreateFlowStep,
  getStepIndex,
  parseReviewReturnSearchParam,
  parseCreateFlowScreenFromPathname,
  resolveCreateFlowBackTarget,
  shouldOfferCreateFlowSaveAndExit,
  templatePathSkippedCommunityRedirect,
  draftStepAfterLink,
  draftStepToContinue,
  draftStepToKeep,
  isDirectTemplateReviewEntry,
  isCreateFlowReadRulePath,
  isCreateFlowTemplatesPickerPath,
  createFlowStepUsesDeckLayout,
  createFlowStepUsesSelectSplitScroll,
} from "../../app/(app)/create/utils/flowSteps";

describe("flowSteps", () => {
  it("places final-review immediately before confirm-stakeholders", () => {
    const i = FLOW_STEP_ORDER.indexOf("final-review");
    const j = FLOW_STEP_ORDER.indexOf("confirm-stakeholders");
    expect(i).toBeGreaterThanOrEqual(0);
    expect(j).toBe(i + 1);
  });

  it("getNextStep returns next step in order", () => {
    expect(getNextStep("communication-methods")).toBe("membership-methods");
    expect(getNextStep("membership-methods")).toBe("decision-approaches");
    expect(getNextStep("decision-approaches")).toBe("conflict-management");
    expect(getNextStep("conflict-management")).toBe("final-review");
    expect(getNextStep("final-review")).toBe("confirm-stakeholders");
  });

  it("getNextStep returns null for last step or invalid", () => {
    expect(getNextStep("completed")).toBeNull();
    expect(getNextStep(null)).toBeNull();
    // @ts-expect-error — exercise invalid step id at runtime
    expect(getNextStep("not-a-step")).toBeNull();
  });

  it("getPreviousStep returns prior step or null", () => {
    expect(getPreviousStep("final-review")).toBe("conflict-management");
    expect(getPreviousStep("confirm-stakeholders")).toBe("final-review");
    expect(getPreviousStep("informational")).toBeNull();
    expect(getPreviousStep(null)).toBeNull();
  });

  it("resumeCreateFlowStep opens the screen the draft was left on", () => {
    expect(resumeCreateFlowStep({ currentStep: "core-values" })).toBe(
      "core-values",
    );
    expect(resumeCreateFlowStep({})).toBe("informational");
    expect(resumeCreateFlowStep(null)).toBe("informational");
  });

  it("resumeCreateFlowStep opens an edit on the finished Rule", () => {
    expect(
      resumeCreateFlowStep({
        currentStep: "core-values",
        editingPublishedRuleId: "rule-1",
      }),
    ).toBe("edit-rule");
  });

  it("isValidStep allows branch-only edit-rule URL segment", () => {
    expect(isValidStep("edit-rule")).toBe(true);
  });

  it("getNextStep and getPreviousStep return null for edit-rule (not in linear order)", () => {
    expect(getNextStep("edit-rule")).toBeNull();
    expect(getPreviousStep("edit-rule")).toBeNull();
  });

  it("getStepIndex matches position in FLOW_STEP_ORDER", () => {
    expect(getStepIndex("informational")).toBe(0);
    expect(getStepIndex("completed")).toBe(FLOW_STEP_ORDER.length - 1);
    // @ts-expect-error — invalid step id
    expect(getStepIndex("bogus")).toBe(-1);
  });

  it("asks kind, description, place, then size", () => {
    expect(getStepIndex("community-structure")).toBe(2);
    expect(getStepIndex("community-context")).toBe(3);
    expect(getStepIndex("community-place")).toBe(4);
    expect(getStepIndex("community-size")).toBe(5);
    expect(getNextStep("community-name")).toBe("community-structure");
    expect(getNextStep("community-structure")).toBe("community-context");
    expect(getNextStep("community-context")).toBe("community-place");
    expect(getNextStep("community-place")).toBe("community-size");
  });

  it("places setup-questions after community-size and before the logo upload", () => {
    expect(getStepIndex("setup-questions")).toBe(6);
    expect(getNextStep("community-size")).toBe("setup-questions");
    expect(getNextStep("setup-questions")).toBe("community-upload");
    expect(getPreviousStep("community-upload")).toBe("setup-questions");
    expect(getPreviousStep("setup-questions")).toBe("community-size");
  });

  it("skipCommunitySave bridges upload → review and review → upload", () => {
    const opts = { skipCommunitySave: true } as const;
    expect(getNextStep("community-upload", opts)).toBe("review");
    expect(getPreviousStep("review", opts)).toBe("community-upload");
  });

  it("skipCommunitySave does not change steps outside the save segment", () => {
    const opts = { skipCommunitySave: true } as const;
    expect(getNextStep("community-size", opts)).toBe("setup-questions");
    expect(getNextStep("setup-questions", opts)).toBe("community-upload");
    expect(getNextStep("review", opts)).toBe("core-values");
    expect(getPreviousStep("communication-methods", opts)).toBe("core-values");
  });

  it("templatePathMode customize skips community setup and walks the decks", () => {
    const opts = { templatePathMode: "customize" as const };
    expect(getNextStep("informational", opts)).toBe("core-values");
    expect(getNextStep("community-name", opts)).toBe("core-values");
    expect(getNextStep("setup-questions", opts)).toBe("core-values");
    expect(getNextStep("core-values", opts)).toBe("communication-methods");
    expect(getNextStep("conflict-management", opts)).toBe("final-review");
    expect(getPreviousStep("core-values", opts)).toBeNull();
    expect(getPreviousStep("final-review", opts)).toBe("conflict-management");
  });

  it("templatePathMode useWithoutChanges runs name, description, place and logo, then skips the decks", () => {
    const opts = { templatePathMode: "useWithoutChanges" as const };
    expect(getNextStep("informational", opts)).toBe("community-name");
    expect(getNextStep("community-name", opts)).toBe("community-context");
    expect(getNextStep("community-context", opts)).toBe("community-place");
    expect(getNextStep("community-place", opts)).toBe("community-upload");
    expect(getNextStep("community-upload", opts)).toBe("final-review");
    expect(getNextStep("setup-questions", opts)).toBe("community-upload");
    expect(getNextStep("core-values", opts)).toBe("final-review");
    expect(getNextStep("final-review", opts)).toBe("confirm-stakeholders");
    expect(getPreviousStep("community-name", opts)).toBeNull();
    expect(getPreviousStep("community-context", opts)).toBe("community-name");
    expect(getPreviousStep("community-upload", opts)).toBe("community-place");
    expect(getPreviousStep("community-place", opts)).toBe("community-context");
    expect(getPreviousStep("final-review", opts)).toBe("community-upload");
  });

  it("templatePathSkippedCommunityRedirect resumes setup steps and leaves decks", () => {
    expect(
      templatePathSkippedCommunityRedirect("setup-questions", "customize"),
    ).toBe("core-values");
    expect(
      templatePathSkippedCommunityRedirect("community-name", "customize"),
    ).toBe("core-values");
    expect(templatePathSkippedCommunityRedirect("review", "customize")).toBe(
      "core-values",
    );
    expect(
      templatePathSkippedCommunityRedirect(
        "setup-questions",
        "useWithoutChanges",
      ),
    ).toBe("community-name");
    expect(
      templatePathSkippedCommunityRedirect(
        "community-name",
        "useWithoutChanges",
      ),
    ).toBeNull();
    expect(
      templatePathSkippedCommunityRedirect("core-values", "useWithoutChanges"),
    ).toBeNull();
    expect(
      templatePathSkippedCommunityRedirect("final-review", "customize"),
    ).toBeNull();
    expect(
      templatePathSkippedCommunityRedirect("setup-questions", undefined),
    ).toBeNull();
    expect(
      templatePathSkippedCommunityRedirect(
        "community-save",
        "useWithoutChanges",
      ),
    ).toBeNull();
    expect(
      templatePathSkippedCommunityRedirect("community-save", "customize"),
    ).toBeNull();
    expect(
      templatePathSkippedCommunityRedirect(FIRST_STEP, "customize"),
    ).toBeNull();
  });

  it("continues a draft on the step it was left on", () => {
    expect(draftStepToContinue({ currentStep: "community-size" })).toBe(
      "community-size",
    );
    expect(
      draftStepToContinue({
        currentStep: "core-values",
        editingPublishedRuleId: "rule-1",
      }),
    ).toBe("edit-rule");
    for (const currentStep of [undefined, FIRST_STEP, "completed"] as const) {
      expect(draftStepToContinue({ currentStep })).toBeNull();
    }
  });

  it("keeps a draft's step while the first step only shows it", () => {
    const draft = { currentStep: "core-values" } as const;
    expect(draftStepToKeep(FIRST_STEP, draft)).toBe("core-values");
    expect(draftStepToKeep("community-size", draft)).toBe("community-size");
    expect(draftStepToKeep(FIRST_STEP, {})).toBe(FIRST_STEP);
  });

  it("takes a draft from a login link only to a later step", () => {
    expect(draftStepAfterLink("review", { currentStep: "core-values" })).toBe(
      "core-values",
    );
    expect(
      draftStepAfterLink("community-name", { currentStep: "community-save" }),
    ).toBe("review");
    for (const currentStep of [
      undefined,
      "community-name",
      "community-save",
      "review",
      "completed",
    ] as const) {
      expect(draftStepAfterLink("review", { currentStep })).toBeNull();
    }
    expect(
      draftStepAfterLink("review", {
        currentStep: "core-values",
        editingPublishedRuleId: "rule-1",
      }),
    ).toBeNull();
    for (const page of [null, "edit-rule"] as const) {
      expect(
        draftStepAfterLink(page, { currentStep: "core-values" }),
      ).toBeNull();
    }
  });

  it("templatePathMode composes with skipCommunitySave", () => {
    const opts = {
      skipCommunitySave: true,
      templatePathMode: "useWithoutChanges" as const,
    };
    expect(getNextStep("community-upload", opts)).toBe("final-review");
    expect(getPreviousStep("final-review", opts)).toBe("community-upload");
  });

  it("resolveCreateFlowBackTarget returns template review from use-without-changes name", () => {
    expect(
      resolveCreateFlowBackTarget(
        "community-name",
        { templatePathMode: "useWithoutChanges" },
        "mutual-aid-mondays",
      ),
    ).toEqual({ kind: "templateReview", slug: "mutual-aid-mondays" });
  });

  it("resolveCreateFlowBackTarget returns photo from use-without-changes final-review", () => {
    expect(
      resolveCreateFlowBackTarget(
        "final-review",
        { templatePathMode: "useWithoutChanges" },
        "mutual-aid-mondays",
      ),
    ).toEqual({ kind: "step", step: "community-upload" });
  });

  it("resolveCreateFlowBackTarget returns template review from customize values", () => {
    expect(
      resolveCreateFlowBackTarget(
        "core-values",
        { templatePathMode: "customize" },
        "mutual-aid-mondays",
      ),
    ).toEqual({ kind: "templateReview", slug: "mutual-aid-mondays" });
  });

  it("resolveCreateFlowBackTarget sends customize final-review back to the conflict deck", () => {
    expect(
      resolveCreateFlowBackTarget(
        "final-review",
        { templatePathMode: "customize" },
        "mutual-aid-mondays",
      ),
    ).toEqual({ kind: "step", step: "conflict-management" });
  });

  it("resolveCreateFlowBackTarget returns template review from name when a slug is set without a mode", () => {
    expect(
      resolveCreateFlowBackTarget(
        "community-name",
        undefined,
        "mutual-aid-mondays",
      ),
    ).toEqual({ kind: "templateReview", slug: "mutual-aid-mondays" });
  });

  it("resolveCreateFlowBackTarget falls back to linear previous when slug is absent", () => {
    expect(
      resolveCreateFlowBackTarget("confirm-stakeholders", undefined, undefined),
    ).toEqual({ kind: "step", step: "final-review" });
  });

  it("resolveCreateFlowBackTarget ignores whitespace-only slug", () => {
    expect(
      resolveCreateFlowBackTarget("confirm-stakeholders", undefined, "   "),
    ).toEqual({ kind: "step", step: "final-review" });
  });

  it("buildTemplateReviewHref encodes slug and optional fromFlow query", () => {
    expect(buildTemplateReviewHref("a/b")).toBe("/create/review-template/a%2Fb");
    expect(buildTemplateReviewHref("mutual-aid", { fromCreateWizard: true })).toBe(
      "/create/review-template/mutual-aid?fromFlow=1",
    );
  });

  it("isCreateFlowTemplatesPickerPath is true only for /create/templates", () => {
    expect(isCreateFlowTemplatesPickerPath("/create/templates")).toBe(true);
    expect(isCreateFlowTemplatesPickerPath("/create/templates/")).toBe(true);
    expect(isCreateFlowTemplatesPickerPath("/create/review-template/consensus")).toBe(
      false,
    );
    expect(isCreateFlowTemplatesPickerPath("/templates")).toBe(false);
    expect(isCreateFlowTemplatesPickerPath("/create/review")).toBe(false);
    expect(isCreateFlowTemplatesPickerPath(null)).toBe(false);
  });

  it("isCreateFlowReadRulePath is true only for /create/read", () => {
    expect(isCreateFlowReadRulePath("/create/read")).toBe(true);
    expect(isCreateFlowReadRulePath("/create/read/")).toBe(true);
    expect(isCreateFlowReadRulePath("/create/review")).toBe(false);
    expect(isCreateFlowReadRulePath("/create/review-template/read")).toBe(
      false,
    );
    expect(isCreateFlowReadRulePath("/read")).toBe(false);
    expect(isCreateFlowReadRulePath(null)).toBe(false);
  });

  it("parseCreateFlowScreenFromPathname ignores template auxiliary routes", () => {
    expect(parseCreateFlowScreenFromPathname("/create/read")).toBeNull();
    expect(parseCreateFlowScreenFromPathname("/create/review")).toBe("review");
    expect(parseCreateFlowScreenFromPathname("/create/templates")).toBeNull();
    expect(
      parseCreateFlowScreenFromPathname("/create/review-template/consensus"),
    ).toBeNull();
  });

  it("parseReviewReturnSearchParam accepts final-review, edit-rule, review, and completed", () => {
    expect(
      parseReviewReturnSearchParam(
        new URLSearchParams("reviewReturn=final-review"),
      ),
    ).toBe("final-review");
    expect(
      parseReviewReturnSearchParam(
        new URLSearchParams("reviewReturn=edit-rule"),
      ),
    ).toBe("edit-rule");
    expect(
      parseReviewReturnSearchParam(new URLSearchParams("reviewReturn=review")),
    ).toBe("review");
    expect(
      parseReviewReturnSearchParam(
        new URLSearchParams("reviewReturn=completed"),
      ),
    ).toBe("completed");
    expect(
      parseReviewReturnSearchParam(new URLSearchParams("reviewReturn=nope")),
    ).toBeNull();
    expect(parseReviewReturnSearchParam(null)).toBeNull();
  });

  it("offers Save and exit on every step once there is an answer", () => {
    for (const step of FLOW_STEP_ORDER) {
      if (step === "completed" || step === FIRST_STEP) continue;
      expect(shouldOfferCreateFlowSaveAndExit(step, true)).toBe(true);
      expect(shouldOfferCreateFlowSaveAndExit(step, false)).toBe(
        step === "edit-rule",
      );
    }
    // The template pages have no step of their own.
    expect(shouldOfferCreateFlowSaveAndExit(null, true)).toBe(true);
    expect(shouldOfferCreateFlowSaveAndExit(null, false)).toBe(false);
  });

  it("offers it on an edited Rule, and Exit on a finished one and on the first step", () => {
    expect(shouldOfferCreateFlowSaveAndExit(FIRST_STEP, true)).toBe(false);
    expect(shouldOfferCreateFlowSaveAndExit("edit-rule", false)).toBe(true);
    expect(shouldOfferCreateFlowSaveAndExit("completed", true)).toBe(false);
  });

  it("isDirectTemplateReviewEntry is true only on template preview without fromFlow", () => {
    expect(
      isDirectTemplateReviewEntry("/create/review-template/consensus"),
    ).toBe(true);
    expect(
      isDirectTemplateReviewEntry(
        "/create/review-template/consensus",
        new URLSearchParams(),
      ),
    ).toBe(true);
    expect(
      isDirectTemplateReviewEntry(
        "/create/review-template/consensus",
        new URLSearchParams("fromFlow=1"),
      ),
    ).toBe(false);
    expect(
      isDirectTemplateReviewEntry(
        "/create/community-name",
        new URLSearchParams(),
      ),
    ).toBe(false);
    expect(isDirectTemplateReviewEntry(null)).toBe(false);
  });

  it("splits the select steps into two scrolling halves", () => {
    expect(createFlowStepUsesSelectSplitScroll("community-structure")).toBe(
      true,
    );
    expect(createFlowStepUsesSelectSplitScroll("setup-questions")).toBe(true);
    expect(createFlowStepUsesSelectSplitScroll("confirm-stakeholders")).toBe(
      true,
    );
    expect(createFlowStepUsesSelectSplitScroll("community-name")).toBe(false);
  });

  it("gives the card decks the full width under one heading", () => {
    for (const step of [
      "communication-methods",
      "membership-methods",
      "conflict-management",
    ] as const) {
      expect(createFlowStepUsesDeckLayout(step)).toBe(true);
      expect(createFlowStepUsesSelectSplitScroll(step)).toBe(false);
    }
    expect(createFlowStepUsesDeckLayout("decision-approaches")).toBe(false);
    expect(createFlowStepUsesDeckLayout(null)).toBe(false);
  });
});
