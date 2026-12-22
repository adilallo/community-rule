import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  CREATE_FLOW_ANONYMOUS_REV_KEY,
  resetAnonymousDraftWriteTracking,
  writeAnonymousCreateFlowState,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import {
  persistDraftPreviewSurfaceColor,
  readDraftPreviewSurfaceColor,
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
    randomPreviewSurfaceColor: vi.fn(() => "hsl(12, 50%, 80%)"),
  };
});

describe("resolvePreviewSurfaceFallback", () => {
  beforeEach(() => {
    window.localStorage.removeItem(CREATE_FLOW_ANONYMOUS_KEY);
    window.localStorage.removeItem(CREATE_FLOW_ANONYMOUS_REV_KEY);
    resetAnonymousDraftWriteTracking();
    vi.mocked(randomPreviewSurfaceColor).mockClear();
  });

  it("reuses a valid fill already on React state", () => {
    expect(resolvePreviewSurfaceFallback("hsl(200, 60%, 80%)")).toBe(
      "hsl(200, 60%, 80%)",
    );
    expect(randomPreviewSurfaceColor).not.toHaveBeenCalled();
  });

  it("reuses a fill already on the anonymous draft", () => {
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({
        title: "Oak Park Commons",
        previewSurfaceColor: "hsl(200, 60%, 80%)",
      }),
    );
    expect(resolvePreviewSurfaceFallback(undefined)).toBe(
      "hsl(200, 60%, 80%)",
    );
    expect(randomPreviewSurfaceColor).not.toHaveBeenCalled();
  });

  it("picks a fill without writing a color-only remnant", () => {
    expect(resolvePreviewSurfaceFallback(undefined)).toBe(
      "hsl(12, 50%, 80%)",
    );
    expect(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBeNull();
  });

  it("writes the fill onto a draft that already has progress", () => {
    expect(
      writeAnonymousCreateFlowState({ title: "Oak Park Commons" }).ok,
    ).toBe(true);
    const rev = window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_REV_KEY);
    persistDraftPreviewSurfaceColor("hsl(12, 50%, 80%)");
    expect(readDraftPreviewSurfaceColor()).toBe("hsl(12, 50%, 80%)");
    expect(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_REV_KEY)).toBe(
      rev,
    );
    expect(
      JSON.parse(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toMatchObject({
      title: "Oak Park Commons",
      previewSurfaceColor: "hsl(12, 50%, 80%)",
    });
  });

  it("does not write this tab’s older draft over a newer one", () => {
    writeAnonymousCreateFlowState({
      title: "Tab A",
      communityContext: "From this tab.",
    });
    const rev = Number.parseInt(
      window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_REV_KEY) ?? "0",
      10,
    );
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({
        title: "Tab B",
        communityContext: "From the other tab.",
      }),
    );
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_REV_KEY,
      String(rev + 1),
    );

    const result = persistDraftPreviewSurfaceColor("hsl(12, 50%, 80%)", {
      title: "Tab A",
      communityContext: "From this tab.",
    });

    expect(result).toEqual({ ok: false, reason: "stale" });
    expect(
      JSON.parse(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toEqual({
      title: "Tab B",
      communityContext: "From the other tab.",
    });
  });

  it("does not replace a fill already stored on the draft", () => {
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({
        title: "Oak Park Commons",
        previewSurfaceColor: "hsl(200, 60%, 80%)",
      }),
    );
    persistDraftPreviewSurfaceColor("hsl(12, 50%, 80%)");
    expect(readDraftPreviewSurfaceColor()).toBe("hsl(200, 60%, 80%)");
  });
});
