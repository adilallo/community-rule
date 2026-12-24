import { describe, it, expect } from "vitest";
import { getProportionBarProgressForCreateFlowStep } from "../../app/(app)/create/utils/createFlowProportionProgress";

describe("getProportionBarProgressForCreateFlowStep", () => {
  it("uses 1-2 on community-structure (third Create Community step)", () => {
    expect(getProportionBarProgressForCreateFlowStep("community-structure")).toBe(
      "1-2",
    );
  });

  it("advances proportion after structure for context and size", () => {
    expect(getProportionBarProgressForCreateFlowStep("community-context")).toBe(
      "1-3",
    );
    expect(getProportionBarProgressForCreateFlowStep("community-size")).toBe(
      "1-4",
    );
  });

  it("maps the rest of Create Community onto part 1, with setup questions at 1-5", () => {
    expect(getProportionBarProgressForCreateFlowStep("setup-questions")).toBe(
      "1-5",
    );
    expect(getProportionBarProgressForCreateFlowStep("community-upload")).toBe(
      "1-6",
    );
    expect(getProportionBarProgressForCreateFlowStep("community-save")).toBe(
      "1-7",
    );
    expect(getProportionBarProgressForCreateFlowStep("review")).toBe("1-8");
  });

  it("starts part 2 with one step filled on core-values", () => {
    expect(getProportionBarProgressForCreateFlowStep("core-values")).toBe(
      "2-1",
    );
  });

  it("uses 2-2 on communication-methods", () => {
    expect(
      getProportionBarProgressForCreateFlowStep("communication-methods"),
    ).toBe("2-2");
  });

  it("uses 2-3 on membership-methods", () => {
    expect(
      getProportionBarProgressForCreateFlowStep("membership-methods"),
    ).toBe("2-3");
  });

  it("uses 2-3 on decision-approaches (Figma Flow — Right Rail)", () => {
    expect(
      getProportionBarProgressForCreateFlowStep("decision-approaches"),
    ).toBe("2-3");
  });

  it("uses 3-0 on conflict-management (start of Review segment)", () => {
    expect(
      getProportionBarProgressForCreateFlowStep("conflict-management"),
    ).toBe("3-0");
  });

  it("uses 3-1 on final-review and 3-2 once the Rule is complete", () => {
    expect(getProportionBarProgressForCreateFlowStep("final-review")).toBe(
      "3-1",
    );
    expect(getProportionBarProgressForCreateFlowStep("completed")).toBe("3-2");
  });

  it("uses 3-2 on confirm-stakeholders", () => {
    expect(
      getProportionBarProgressForCreateFlowStep("confirm-stakeholders"),
    ).toBe("3-2");
  });

  it("uses 3-2 on edit-rule (the end of the Review part)", () => {
    expect(getProportionBarProgressForCreateFlowStep("edit-rule")).toBe("3-2");
  });
});
