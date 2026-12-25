import { act, waitFor } from "@testing-library/react";
import type { ChangeEvent } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useCommunityAvatarUpload } from "../../../app/(app)/create/hooks/useCommunityAvatarUpload";
import { useCreateFlow } from "../../../app/(app)/create/context/CreateFlowContext";
import type { CreateFlowState } from "../../../app/(app)/create/types";
import { renderWithProviders } from "../../utils/test-utils";

vi.mock("../../../lib/create/uploadToServer", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("../../../lib/create/uploadToServer")
  >()),
  uploadCreateFlowFile: vi.fn(async () => ({ url: "/api/uploads/avatar-1" })),
}));

describe("useCommunityAvatarUpload", () => {
  beforeEach(() => window.localStorage.clear());

  it("drops the old card color when a new photo is stored", async () => {
    let state: CreateFlowState = {};
    let replaceState!: ReturnType<typeof useCreateFlow>["replaceState"];
    let upload!: ReturnType<typeof useCommunityAvatarUpload>;
    function Probe() {
      const flow = useCreateFlow();
      state = flow.state;
      replaceState = flow.replaceState;
      upload = useCommunityAvatarUpload();
      return null;
    }
    renderWithProviders(<Probe />);
    act(() =>
      replaceState({
        title: "Oak Park Commons",
        previewSurfaceColor: "hsl(72, 92%, 89%)",
      }),
    );

    await act(() =>
      upload.handleFileChange({
        target: {
          files: [new File(["x"], "garden.png", { type: "image/png" })],
          value: "garden.png",
        },
      } as unknown as ChangeEvent<HTMLInputElement>),
    );

    await waitFor(() =>
      expect(state.communityAvatarUrl).toBe("/api/uploads/avatar-1"),
    );
    expect(state.previewSurfaceColor).toBeUndefined();
  });
});
