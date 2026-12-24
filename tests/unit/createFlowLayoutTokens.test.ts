import { describe, it, expect } from "vitest";
import {
  CREATE_FLOW_SCROLL_END_PAD_CLASS,
  CREATE_FLOW_VIEWPORT_FRAME_CLASS,
} from "../../app/(app)/create/components/createFlowLayoutTokens";

describe("createFlowLayoutTokens", () => {
  it("locks the frame to the window only from 480px tall", () => {
    const classes = CREATE_FLOW_VIEWPORT_FRAME_CLASS.split(" ");
    expect(classes).toEqual(
      expect.arrayContaining([
        "min-h-dvh",
        "tall:h-dvh",
        "tall:max-h-dvh",
        "tall:overflow-hidden",
      ]),
    );
    // Without the prefix, a short window could not scroll to the footer.
    expect(classes).not.toContain("h-dvh");
    expect(classes).not.toContain("overflow-hidden");
  });

  it("pads option scrollports past the footer scrim", () => {
    expect(CREATE_FLOW_SCROLL_END_PAD_CLASS).toBe("pb-12");
  });
});
