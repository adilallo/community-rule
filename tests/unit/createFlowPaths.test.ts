import { describe, expect, it } from "vitest";
import {
  CREATE_FLOW_COMMUNITY_SAVE_FORM_ID,
  CREATE_FLOW_SYNC_DRAFT_QUERY,
  CREATE_FLOW_SYNC_DRAFT_VALUE,
  CREATE_ROUTES,
  createFlowStepPath,
  createReadRulePath,
  createFlowStepPathAfterStrippingReviewReturn,
  createFlowStepPathWithSyncDraft,
  isDraftReturnPath,
  withDraftSaveId,
  withLinkRevision,
} from "../../app/(app)/create/utils/createFlowPaths";
import {
  CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY,
  CREATE_FLOW_REVIEW_RETURN_QUERY_KEY,
} from "../../app/(app)/create/utils/flowSteps";

describe("createFlowPaths (CR-92 §2)", () => {
  it("createFlowStepPath builds segment path", () => {
    expect(createFlowStepPath("review")).toBe("/create/review");
  });

  it("createFlowStepPath encodes query", () => {
    expect(
      createFlowStepPath("completed", { celebrate: "1", foo: "bar" }),
    ).toBe("/create/completed?celebrate=1&foo=bar");
  });

  it("createFlowStepPathWithSyncDraft", () => {
    expect(createFlowStepPathWithSyncDraft("final-review")).toBe(
      `/create/final-review?${CREATE_FLOW_SYNC_DRAFT_QUERY}=${CREATE_FLOW_SYNC_DRAFT_VALUE}`,
    );
  });

  it("withDraftSaveId names the save on a syncDraft path, over any earlier name", () => {
    expect(withDraftSaveId("/create/review?syncDraft=1", "b")).toBe(
      "/create/review?syncDraft=1&draftSave=b",
    );
    expect(
      withDraftSaveId("/create/review?draftSave=a&syncDraft=1&x=2#top", "b"),
    ).toBe("/create/review?draftSave=b&syncDraft=1&x=2#top");
  });

  it("withDraftSaveId leaves a path that moves no draft as it is", () => {
    for (const path of ["/", "/learn", "/learn?a=b%20c", "/create/review?syncDraft=0"]) {
      expect(withDraftSaveId(path, "b")).toBe(path);
      expect(withLinkRevision(path, "b")).toBe(path);
    }
  });

  it("isDraftReturnPath knows the pages a link brings a draft back to", () => {
    const path = createFlowStepPathWithSyncDraft("core-values");
    expect(isDraftReturnPath(path)).toBe(true);
    expect(isDraftReturnPath(withDraftSaveId(path, "b"))).toBe(true);
    expect(isDraftReturnPath("/create/core-values")).toBe(false);
    expect(isDraftReturnPath("/profile?syncDraft=1")).toBe(false);
  });

  it("createFlowStepPathAfterStrippingReviewReturn drops reviewReturn and manageStakeholders", () => {
    const sp = new URLSearchParams(
      `a=1&${CREATE_FLOW_REVIEW_RETURN_QUERY_KEY}=final-review&${CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY}=1&b=2`,
    );
    expect(createFlowStepPathAfterStrippingReviewReturn("final-review", sp)).toBe(
      "/create/final-review?a=1&b=2",
    );
  });

  it("createReadRulePath names the screen to go back to", () => {
    expect(createReadRulePath("final-review")).toBe(
      "/create/read?reviewReturn=final-review",
    );
    expect(createReadRulePath("edit-rule")).toBe(
      "/create/read?reviewReturn=edit-rule",
    );
  });

  it("CREATE_ROUTES constants", () => {
    expect(CREATE_ROUTES.review).toBe("/create/review");
    expect(CREATE_ROUTES.templatesPicker).toBe("/create/templates");
    expect(CREATE_ROUTES.completed).toBe("/create/completed");
  });

  it("exposes a stable form id for the save-progress email step", () => {
    expect(CREATE_FLOW_COMMUNITY_SAVE_FORM_ID).toBe(
      "create-flow-community-save",
    );
  });
});
