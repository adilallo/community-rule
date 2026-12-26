import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { CORE_VALUE_DETAILS_STORAGE_KEY } from "../../app/(app)/create/utils/coreValueDetailsLocalStorage";
import { hasBrowserCreateFlowDraft } from "../../app/(app)/create/utils/createRuleEntry";

describe("hasBrowserCreateFlowDraft", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  it("is false when nothing is stored", () => {
    expect(hasBrowserCreateFlowDraft()).toBe(false);
  });

  it("ignores a step-and-fill remnant left after Save and exit", () => {
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({
        currentStep: "final-review",
        previewSurfaceColor: "hsl(12, 50%, 80%)",
      }),
    );
    expect(hasBrowserCreateFlowDraft()).toBe(false);
  });

  it("is true once there is an answer", () => {
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({
        title: "Garden coop",
        currentStep: "community-size",
      }),
    );
    expect(hasBrowserCreateFlowDraft()).toBe(true);
  });

  it("treats leftover core-value details as a draft", () => {
    window.localStorage.setItem(
      CORE_VALUE_DETAILS_STORAGE_KEY,
      JSON.stringify({ "1": { meaning: "m", signals: "s" } }),
    );
    expect(hasBrowserCreateFlowDraft()).toBe(true);
  });
});
