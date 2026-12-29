import { describe, expect, it } from "vitest";
import {
  formatAlternativeReasonLine,
  formatRecommendationWhyLine,
} from "../../lib/create/formatRecommendationWhyLine";
import type { GroupAnswers } from "../../lib/create/deckTypes";
import messages from "../../messages/en/index";

const copy = messages.create.customRule.recommendations;
const emptyAnswers: GroupAnswers = {
  size: null,
  mainKind: null,
  otherKinds: [],
  scale: [],
  stage: null,
  traits: {},
};

describe("formatRecommendationWhyLine", () => {
  it("builds a fit line from kind and size", () => {
    expect(
      formatRecommendationWhyLine(
        { kind: "fit", matched: ["kind"] },
        { ...emptyAnswers, mainKind: "workersCoop", size: "sixToTwelve" },
        copy,
      ),
    ).toBe("Recommended. Fits a worker co-op of 6 to 12 people");
  });

  it("names a tenant union in the why line", () => {
    expect(
      formatRecommendationWhyLine(
        { kind: "fit", matched: ["kind"] },
        {
          ...emptyAnswers,
          mainKind: "tenantUnion",
          size: "thirteenToOneHundred",
        },
        copy,
      ),
    ).toBe("Recommended. Fits a tenant union of 13 to 100 people");
  });

  it("skips kind when the answer is Other", () => {
    expect(
      formatRecommendationWhyLine(
        { kind: "fit", matched: ["kind"] },
        { ...emptyAnswers, mainKind: "other", size: "thirteenToOneHundred" },
        copy,
      ),
    ).toBe("Recommended. Fits a community of 13 to 100 people");
  });

  it("builds an added line from the setup answer", () => {
    expect(
      formatRecommendationWhyLine(
        { kind: "added", answer: "employer" },
        emptyAnswers,
        copy,
      ),
    ).toBe("Added because you said you pay some people to do your work");
  });

  it("reads the alternative reason line from messages", () => {
    expect(formatAlternativeReasonLine("earlyStage", copy)).toBe(
      "Suggested because you said your community is at an early stage",
    );
    expect(formatAlternativeReasonLine(undefined, copy)).toBe("");
  });
});
