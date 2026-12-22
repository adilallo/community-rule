import { useLayoutEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { useCreateFlow } from "../../app/(app)/create/context/CreateFlowContext";
import {
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push,
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => "/create/review",
  useSearchParams: () => new URLSearchParams(),
}));

function SeedPicks() {
  const { updateState, state } = useCreateFlow();
  useLayoutEffect(() => {
    updateState({
      title: "Garden coop",
      selectedCoreValueIds: ["solidarity"],
      selectedCommunicationMethodIds: ["signal"],
      coreValueDetailsByChipId: {
        solidarity: { meaning: "We show up.", signals: "Weekly" },
      },
      communicationMethodDetailsById: {
        signal: {
          corePrinciple: "We write it down.",
          logisticsAdmin: "",
          codeOfConduct: "",
        },
      },
    });
  }, [updateState]);
  return (
    <div>
      <div data-testid="core">
        {(state.selectedCoreValueIds ?? []).join(",")}
      </div>
      <div data-testid="comm">
        {(state.selectedCommunicationMethodIds ?? []).join(",")}
      </div>
      <div data-testid="details">
        {Object.keys(state.coreValueDetailsByChipId ?? {}).join(",")}
      </div>
    </div>
  );
}

describe("Create custom from Here is your community", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    push.mockReset();
  });

  it("keeps every pick, meaning, and card when Create custom is pressed", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ user: null }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      ),
    );

    render(
      <CreateFlowLayoutClient>
        <SeedPicks />
      </CreateFlowLayoutClient>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("core").textContent).toBe("solidarity");
    });

    expect(
      screen.queryByRole("button", { name: "Create from template" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Write your Rule" }));

    expect(screen.getByTestId("core").textContent).toBe("solidarity");
    expect(screen.getByTestId("comm").textContent).toBe("signal");
    expect(screen.getByTestId("details").textContent).toBe("solidarity");
    expect(push).toHaveBeenCalledWith("/create/core-values");
  });
});
