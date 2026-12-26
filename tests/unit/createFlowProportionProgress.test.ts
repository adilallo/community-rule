import { describe, it, expect } from "vitest";
import { getProportionBarProgressForCreateFlowStep } from "../../app/(app)/create/utils/createFlowProportionProgress";

describe("getProportionBarProgressForCreateFlowStep", () => {
  it("uses 1-2 on community-structure (third Create Community step)", () => {
    expect(getProportionBarProgressForCreateFlowStep("community-structure")).toBe(
      "1-2",
    );
  });

  it("advances proportion after structure for context, place and size", () => {
    expect(getProportionBarProgressForCreateFlowStep("community-context")).toBe(
      "1-3",
    );
    expect(getProportionBarProgressForCreateFlowStep("community-place")).toBe(
      "1-4",
    );
    expect(getProportionBarProgressForCreateFlowStep("community-size")).toBe(
      "1-5",
    );
  });

  it("maps the rest of Create Community onto part 1, with setup questions at 1-6", () => {
    expect(getProportionBarProgressForCreateFlowStep("setup-questions")).toBe(
      "1-6",
    );
    expect(getProportionBarProgressForCreateFlowStep("community-upload")).toBe(
      "1-7",
    );
    expect(getProportionBarProgressForCreateFlowStep("community-save")).toBe(
      "1-8",
    );
    expect(getProportionBarProgressForCreateFlowStep("review")).toBe("1-9");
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

  it("uses 2-4 on decision-approaches", () => {
    expect(
      getProportionBarProgressForCreateFlowStep("decision-approaches"),
    ).toBe("2-4");
  });

  it("uses 2-5 on conflict-management (part 2 is full)", () => {
    expect(
      getProportionBarProgressForCreateFlowStep("conflict-management"),
    ).toBe("2-5");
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
