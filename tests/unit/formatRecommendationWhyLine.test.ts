import { describe, expect, it } from "vitest";
import {
  formatAlternativeReasonLine,
  formatReasonAgainstLine,
  formatRecommendationWhyLine,
} from "../../lib/create/formatRecommendationWhyLine";
import {
  KINDS,
  SIZE_BANDS,
  type GroupAnswers,
  type MatchedFacet,
} from "../../lib/create/deckTypes";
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
  const coop: GroupAnswers = {
    ...emptyAnswers,
    mainKind: "workersCoop",
    size: "sixteenToFifty",
  };

  it("names the kind, the size or both, whichever speaks for it", () => {
    const line = (matched: MatchedFacet[]) =>
      formatRecommendationWhyLine({ kind: "fit", matched }, coop, copy);
    expect(line(["kind", "size"])).toBe(
      "Recommended. Fits a worker co-op of 16 to 50 people",
    );
    expect(line(["kind"])).toBe("Recommended. Fits a worker co-op");
    expect(line(["size"])).toBe(
      "Recommended. Fits a community of 16 to 50 people",
    );
    expect(line([])).toBe("Recommended");
  });

  it("names another kind that added the point", () => {
    expect(
      formatRecommendationWhyLine(
        { kind: "fit", matched: [], otherKind: "creditUnion" },
        coop,
        copy,
      ),
    ).toBe("Recommended. Fits a credit union or consumer co-op");
  });

  it("has words for every kind but Other, and for every size", () => {
    expect(Object.keys(copy.group.kind).sort()).toEqual(
      KINDS.filter((kind) => kind !== "other").sort(),
    );
    expect(Object.keys(copy.group.size)).toEqual([...SIZE_BANDS]);
  });

  it("names the setup answer that added the point", () => {
    expect(
      formatRecommendationWhyLine(
        { kind: "opened", answer: "employer" },
        coop,
        copy,
      ),
    ).toBe("Suggested because you said you pay some people to do your work");
    expect(
      formatRecommendationWhyLine(
        { kind: "opened", answer: "nationalOrGlobal" },
        coop,
        copy,
      ),
    ).toBe(
      "Suggested because you said your community works across a country or the world",
    );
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

  it("says why an agreement does not suit the group", () => {
    expect(
      formatReasonAgainstLine("hierarchical-decision-making", "kind", copy),
    ).toBe(
      "Not recommended for your group. It is written for a business run by its owners.",
    );
    expect(formatReasonAgainstLine("shared-money", "kind", copy)).toBe("");
  });
});
