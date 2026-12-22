import { beforeEach, describe, expect, it } from "vitest";
import {
  absorbTemplateReviewReferrer,
  readStoredTemplateReviewBackTarget,
  rememberTemplateReviewBackFromPath,
  TEMPLATE_REVIEW_BACK_STORAGE_KEY,
  templateReviewBackTargetFromPath,
  templateReviewBackTargetFromReferrer,
} from "../../lib/create/templateReviewBackTarget";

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

describe("templateReviewBackTargetFromPath", () => {
  it("classifies the catalog and Home, and ignores the detail page", () => {
    expect(templateReviewBackTargetFromPath("/templates")).toBe("/templates");
    expect(templateReviewBackTargetFromPath("/")).toBe("/");
    expect(
      templateReviewBackTargetFromPath("/create/review-template/consensus"),
    ).toBeNull();
  });
});

describe("rememberTemplateReviewBackFromPath", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("stores /templates from the catalog, then Home from Home cards", () => {
    rememberTemplateReviewBackFromPath("/");
    rememberTemplateReviewBackFromPath("/templates");
    expect(readStoredTemplateReviewBackTarget()).toBe("/templates");

    rememberTemplateReviewBackFromPath("/");
    expect(readStoredTemplateReviewBackTarget()).toBe("/");
  });

  it("does not wipe a catalog return when the previous path is the detail page", () => {
    rememberTemplateReviewBackFromPath("/templates");
    rememberTemplateReviewBackFromPath("/create/review-template/consensus");
    expect(readStoredTemplateReviewBackTarget()).toBe("/templates");
  });
});

describe("absorbTemplateReviewReferrer", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("keeps /templates after Home → Templates → detail when referrer is still Home", () => {
    rememberTemplateReviewBackFromPath("/");
    rememberTemplateReviewBackFromPath("/templates");
    absorbTemplateReviewReferrer("https://example.com/");
    expect(readStoredTemplateReviewBackTarget()).toBe("/templates");
  });

  it("does not let a detail-page refresh overwrite a stored /templates return", () => {
    rememberTemplateReviewBackFromPath("/templates");
    absorbTemplateReviewReferrer(
      "https://example.com/create/review-template/consensus",
    );
    expect(readStoredTemplateReviewBackTarget()).toBe("/templates");
    expect(window.sessionStorage.getItem(TEMPLATE_REVIEW_BACK_STORAGE_KEY)).toBe(
      "/templates",
    );
  });

  it("promotes /templates when a full load still has that referrer", () => {
    rememberTemplateReviewBackFromPath("/");
    absorbTemplateReviewReferrer("https://example.com/templates");
    expect(readStoredTemplateReviewBackTarget()).toBe("/templates");
  });
});
