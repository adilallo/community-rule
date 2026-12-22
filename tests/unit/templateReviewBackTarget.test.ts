import { describe, expect, it } from "vitest";
import { templateReviewBackTargetFromReferrer } from "../../lib/create/templateReviewBackTarget";

describe("templateReviewBackTargetFromReferrer", () => {
  it("returns /templates when the catalog sent the user", () => {
    expect(
      templateReviewBackTargetFromReferrer("https://example.com/templates"),
    ).toBe("/templates");
  });

  it("returns Home when the referrer is Home", () => {
    expect(templateReviewBackTargetFromReferrer("https://example.com/")).toBe(
      "/",
    );
  });
});
