import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  CREATE_FLOW_ANONYMOUS_REV_KEY,
  resetAnonymousDraftWriteTracking,
  writeAnonymousCreateFlowState,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import {
  draftHasPhoto,
  resolvePreviewSurfaceFallback,
} from "../../app/(app)/create/utils/resolvePreviewSurfaceFallback";
import { randomPreviewSurfaceColor } from "../../lib/create/previewSurfaceColor";

vi.mock("../../lib/create/previewSurfaceColor", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("../../lib/create/previewSurfaceColor")
    >();
  return {
    ...actual,
    randomPreviewSurfaceColor: vi.fn(() => "hsl(72, 92%, 89%)"),
  };
});

describe("resolvePreviewSurfaceFallback", () => {
  beforeEach(() => {
    window.localStorage.removeItem(CREATE_FLOW_ANONYMOUS_KEY);
    window.localStorage.removeItem(CREATE_FLOW_ANONYMOUS_REV_KEY);
    resetAnonymousDraftWriteTracking();
    vi.mocked(randomPreviewSurfaceColor).mockClear();
  });

  it("reuses a tint already on React state", () => {
    expect(
      resolvePreviewSurfaceFallback({
        previewSurfaceColor: "hsl(174, 97%, 89%)",
      }),
    ).toBe("hsl(174, 97%, 89%)");
    expect(randomPreviewSurfaceColor).not.toHaveBeenCalled();
  });

  it("reuses a fill already on the anonymous draft", () => {
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({
        title: "Oak Park Commons",
        previewSurfaceColor: "hsl(174, 97%, 89%)",
      }),
    );
    expect(resolvePreviewSurfaceFallback(undefined)).toBe(
      "hsl(174, 97%, 89%)",
    );
    expect(randomPreviewSurfaceColor).not.toHaveBeenCalled();
  });

  it("picks a fill without writing a color-only remnant", () => {
    expect(resolvePreviewSurfaceFallback(undefined)).toBe(
      "hsl(72, 92%, 89%)",
    );
    expect(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBeNull();
  });

  it("swaps the free random color an older draft holds for one of the eight", () => {
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({
        title: "Oak Park Commons",
        previewSurfaceColor: "hsl(200, 60%, 80%)",
      }),
    );
    expect(
      resolvePreviewSurfaceFallback({
        previewSurfaceColor: "hsl(200, 60%, 80%)",
      }),
    ).toBe("hsl(72, 92%, 89%)");
  });

  it("keeps the fill that the page shows while the draft has none", () => {
    expect(resolvePreviewSurfaceFallback({}, "hsl(174, 97%, 89%)")).toBe(
      "hsl(174, 97%, 89%)",
    );
    expect(randomPreviewSurfaceColor).not.toHaveBeenCalled();
  });

  it("takes neither the fill nor the photo of another draft for a finished Rule", () => {
    writeAnonymousCreateFlowState({
      title: "Oak Park Commons",
      communityAvatarFileName: "garden.png",
      previewSurfaceColor: "hsl(174, 97%, 89%)",
    });
    const edit = {
      title: "River Repair Club",
      editingPublishedRuleId: "rule-1",
    };
    expect(draftHasPhoto(edit)).toBe(false);
    expect(resolvePreviewSurfaceFallback(edit)).toBe("hsl(72, 92%, 89%)");
  });

  it("knows a guest's photo before it has a URL", () => {
    writeAnonymousCreateFlowState({ title: "Oak Park Commons" });
    expect(draftHasPhoto()).toBe(false);
    writeAnonymousCreateFlowState({
      title: "Oak Park Commons",
      communityAvatarFileName: "garden.png",
    });
    expect(draftHasPhoto()).toBe(true);
  });
});
