import { useEffect, useLayoutEffect, useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/react";
import {
  renderWithProviders as render,
  renderWithStoredDraft,
  screen,
} from "../utils/test-utils";
import "@testing-library/jest-dom/vitest";
import { FinalReviewScreen } from "../../app/(app)/create/screens/review/FinalReviewScreen";
import { useCreateFlow } from "../../app/(app)/create/context/CreateFlowContext";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  CREATE_FLOW_ANONYMOUS_REV_KEY,
  resetAnonymousDraftWriteTracking,
  writeAnonymousCreateFlowState,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import {
  dominantColorFromImageUrl,
  randomPreviewSurfaceColor,
} from "../../lib/create/previewSurfaceColor";
import type { CreateFlowState } from "../../app/(app)/create/types";

vi.mock("../../lib/create/previewSurfaceColor", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("../../lib/create/previewSurfaceColor")
    >();
  return {
    ...actual,
    dominantColorFromImageUrl: vi.fn(async () => "hsl(20, 48%, 82%)"),
    randomPreviewSurfaceColor: vi.fn(() => "hsl(72, 92%, 89%)"),
  };
});

/** The filled card around the community's name. */
function reviewCard(): HTMLElement | null {
  return screen
    .getByRole("button", { name: /Oak Park Commons/i })
    .closest<HTMLElement>('[style*="background-color"]');
}

function FinalReviewWithAvatar() {
  const { replaceState } = useCreateFlow();
  useLayoutEffect(() => {
    replaceState({
      title: "Oak Park Commons",
      communityContext: "Local mutual aid.",
      communityAvatarUrl: "/api/uploads/avatar-1",
    });
  }, [replaceState]);
  return <FinalReviewScreen />;
}

function FinalReviewWithStateProbe({
  initial,
  onState,
}: {
  initial: CreateFlowState;
  onState: (_state: CreateFlowState) => void;
}) {
  const { state, replaceState } = useCreateFlow();
  useLayoutEffect(() => {
    replaceState(initial);
  }, [replaceState, initial]);
  useEffect(() => {
    onState(state);
  }, [onState, state]);
  if (state.title !== initial.title) return null;
  if (
    initial.previewSurfaceColor &&
    state.previewSurfaceColor !== initial.previewSurfaceColor
  ) {
    return null;
  }
  return <FinalReviewScreen />;
}

describe("Final review preview surface", () => {
  beforeEach(() => {
    window.localStorage.removeItem(CREATE_FLOW_ANONYMOUS_KEY);
    window.localStorage.removeItem(CREATE_FLOW_ANONYMOUS_REV_KEY);
    resetAnonymousDraftWriteTracking();
    vi.mocked(randomPreviewSurfaceColor).mockClear();
  });
  it("fills the card from the uploaded logo’s most common color", async () => {
    render(<FinalReviewWithAvatar />);

    await waitFor(() => {
      expect(reviewCard()).toHaveStyle({
        backgroundColor: "hsl(20, 48%, 82%)",
      });
    });
    expect(vi.mocked(dominantColorFromImageUrl)).toHaveBeenCalledWith(
      "/api/uploads/avatar-1",
    );
    expect(
      screen.getByRole("img", { name: "Oak Park Commons" }),
    ).toHaveAttribute("src", expect.stringContaining("avatar-1"));
  });

  it("writes a fallback fill onto the draft when no logo is uploaded", async () => {
    let latest: CreateFlowState = {};
    render(
      <FinalReviewWithStateProbe
        initial={{
          title: "Oak Park Commons",
          communityContext: "Local mutual aid.",
        }}
        onState={(state) => {
          latest = state;
        }}
      />,
    );

    await waitFor(() => {
      expect(latest.previewSurfaceColor).toBe("hsl(72, 92%, 89%)");
    });
    expect(vi.mocked(randomPreviewSurfaceColor)).toHaveBeenCalled();
  });

  it("reuses a fallback saved only in localStorage across a fresh mount", async () => {
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({
        title: "Oak Park Commons",
        communityContext: "Local mutual aid.",
        previewSurfaceColor: "hsl(174, 97%, 89%)",
      }),
    );
    let latest: CreateFlowState = {};
    render(
      <FinalReviewWithStateProbe
        initial={{
          title: "Oak Park Commons",
          communityContext: "Local mutual aid.",
        }}
        onState={(state) => {
          latest = state;
        }}
      />,
    );

    await waitFor(() => {
      expect(latest.previewSurfaceColor).toBe("hsl(174, 97%, 89%)");
    });
    expect(vi.mocked(randomPreviewSurfaceColor)).not.toHaveBeenCalled();
  });

  it("reuses the stored fallback instead of picking a new color", async () => {
    vi.mocked(randomPreviewSurfaceColor).mockClear();
    render(
      <FinalReviewWithStateProbe
        initial={{
          title: "Oak Park Commons",
          communityContext: "Local mutual aid.",
          previewSurfaceColor: "hsl(174, 97%, 89%)",
        }}
        onState={() => {}}
      />,
    );

    await waitFor(() => {
      expect(reviewCard()).toHaveStyle({
        backgroundColor: "hsl(174, 97%, 89%)",
      });
    });
    expect(vi.mocked(randomPreviewSurfaceColor)).not.toHaveBeenCalled();
  });

  it("swaps an older draft's random color for one of the eight tints", async () => {
    let latest: CreateFlowState = {};
    render(
      <FinalReviewWithStateProbe
        initial={{
          title: "Oak Park Commons",
          communityContext: "Local mutual aid.",
          previewSurfaceColor: "hsl(200, 60%, 80%)",
        }}
        onState={(state) => {
          latest = state;
        }}
      />,
    );

    await waitFor(() => {
      expect(latest.previewSurfaceColor).toBe("hsl(72, 92%, 89%)");
    });
  });

  it("keeps the photo's color on the draft, for the finished Rule", async () => {
    let latest: CreateFlowState = {};
    render(
      <FinalReviewWithStateProbe
        initial={{
          title: "Oak Park Commons",
          communityContext: "Local mutual aid.",
          communityAvatarUrl: "/api/uploads/avatar-1",
        }}
        onState={(state) => {
          latest = state;
        }}
      />,
    );

    await waitFor(() => {
      expect(latest.previewSurfaceColor).toBe("hsl(20, 48%, 82%)");
    });
  });

  it("puts the photo's color in place of a tint", async () => {
    let latest: CreateFlowState = {};
    render(
      <FinalReviewWithStateProbe
        initial={{
          title: "Oak Park Commons",
          communityContext: "Local mutual aid.",
          communityAvatarUrl: "/api/uploads/avatar-1",
          previewSurfaceColor: "hsl(174, 97%, 89%)",
        }}
        onState={(state) => {
          latest = state;
        }}
      />,
    );

    await waitFor(() => {
      expect(latest.previewSurfaceColor).toBe("hsl(20, 48%, 82%)");
    });
  });

  it("keeps the photo's color when the photo no longer loads", async () => {
    vi.mocked(dominantColorFromImageUrl).mockResolvedValueOnce(null);
    let latest: CreateFlowState = {};
    render(
      <FinalReviewWithStateProbe
        initial={{
          title: "Oak Park Commons",
          communityContext: "Local mutual aid.",
          communityAvatarUrl: "/api/uploads/avatar-1",
          previewSurfaceColor: "hsl(340, 48%, 82%)",
        }}
        onState={(state) => {
          latest = state;
        }}
      />,
    );

    await waitFor(() => {
      expect(reviewCard()).toHaveStyle({
        backgroundColor: "hsl(340, 48%, 82%)",
      });
    });
    expect(latest.previewSurfaceColor).toBe("hsl(340, 48%, 82%)");
  });

  it("does not store a tint while a guest's photo is still being read", async () => {
    let latest: CreateFlowState = {};
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({
        title: "Oak Park Commons",
        communityContext: "Local mutual aid.",
        communityAvatarFileName: "garden.png",
      }),
    );
    render(
      <FinalReviewWithStateProbe
        initial={{
          title: "Oak Park Commons",
          communityContext: "Local mutual aid.",
          communityAvatarFileName: "garden.png",
        }}
        onState={(state) => {
          latest = state;
        }}
      />,
    );

    await waitFor(() => {
      expect(reviewCard()).toHaveStyle({
        backgroundColor: "hsl(174, 97%, 89%)",
      });
    });
    expect(latest.previewSurfaceColor).toBeUndefined();
    expect(vi.mocked(randomPreviewSurfaceColor)).not.toHaveBeenCalled();
  });

  it("does not write this tab’s older draft over a newer one when resolving the fill", async () => {
    writeAnonymousCreateFlowState({
      title: "Tab A",
      communityContext: "From this tab.",
    });

    function StaleTabThenFinalReview() {
      const { state, replaceState } = useCreateFlow();
      const [showReview, setShowReview] = useState(false);
      useLayoutEffect(() => {
        replaceState({
          title: "Tab A",
          communityContext: "From this tab.",
        });
      }, [replaceState]);
      useEffect(() => {
        if (state.title !== "Tab A") return;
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
          String(rev + 1000),
        );
        setShowReview(true);
      }, [state.title]);
      if (!showReview) return null;
      return <FinalReviewScreen />;
    }

    renderWithStoredDraft(<StaleTabThenFinalReview />);

    await waitFor(() => {
      expect(
        JSON.parse(
          window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}",
        ).title,
      ).toBe("Tab B");
    });
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /Tab B/i }),
      ).toBeInTheDocument();
    });
  });
});
