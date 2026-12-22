import { afterEach, describe, it, expect } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import {
  CreateFlowProvider,
  useCreateFlow,
} from "../../app/(app)/create/context/CreateFlowContext";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  CREATE_FLOW_ANONYMOUS_REV_KEY,
  CREATE_FLOW_TRANSFER_PENDING_KEY,
  writeAnonymousCreateFlowState,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import { seedContinuedDraftLocalStorage } from "../../app/(app)/create/utils/seedContinuedDraftLocalStorage";
import type { CreateFlowState } from "../../app/(app)/create/types";

/**
 * Harness: mounts a consumer that renders the state we want to assert on and
 * exposes imperative handles (updateState, resetCustomRuleSelections) via
 * window globals. Keeps the test readable vs. threading refs everywhere.
 */
function Harness() {
  const {
    state,
    updateState,
    resetCustomRuleSelections,
    setMethodSectionsPinCommitted,
    clearState,
  } = useCreateFlow();
  (window as unknown as { __updateState: typeof updateState }).__updateState =
    updateState;
  (window as unknown as { __clearState: typeof clearState }).__clearState =
    clearState;
  (
    window as unknown as { __resetCustomRule: typeof resetCustomRuleSelections }
  ).__resetCustomRule = resetCustomRuleSelections;
  (
    window as unknown as {
      __setPin: typeof setMethodSectionsPinCommitted;
    }
  ).__setPin = setMethodSectionsPinCommitted;
  return (
    <>
      <div data-testid="title">{state.title ?? ""}</div>
      <div data-testid="core">
        {(state.selectedCoreValueIds ?? []).join(",")}
      </div>
      <div data-testid="comm">
        {(state.selectedCommunicationMethodIds ?? []).join(",")}
      </div>
      <div data-testid="details">
        {Object.keys(state.coreValueDetailsByChipId ?? {}).join(",")}
      </div>
      <div data-testid="snapshot">
        {(state.coreValuesChipsSnapshot ?? []).map((r) => r.id).join(",")}
      </div>
      <div data-testid="pin-method">
        {state.methodSectionsPinCommitted?.communication ? "yes" : "no"}
      </div>
      <div data-testid="size">
        {(state.selectedCommunitySizeIds ?? []).join(",")}
      </div>
      <div data-testid="kind">
        {(state.selectedOrganizationTypeIds ?? []).join(",")}
      </div>
      <div data-testid="maturity">
        {(state.selectedMaturityIds ?? []).join(",")}
      </div>
    </>
  );
}

function getUpdateState() {
  return (window as unknown as { __updateState: (u: unknown) => void })
    .__updateState;
}

function getResetCustomRule() {
  return (window as unknown as { __resetCustomRule: () => void })
    .__resetCustomRule;
}

function getClearState() {
  return (window as unknown as { __clearState: () => void }).__clearState;
}

const continuedDraft: CreateFlowState = {
  title: "Garden coop",
  currentStep: "communication-methods",
  selectedCoreValueIds: ["solidarity"],
  selectedCommunicationMethodIds: ["signal"],
  coreValueDetailsByChipId: {
    solidarity: { meaning: "We show up.", signals: "Weekly" },
  },
};

describe("CreateFlowContext — resetCustomRuleSelections", () => {
  it("clears all custom-rule stage selections while keeping community stage", () => {
    render(
      <CreateFlowProvider>
        <Harness />
      </CreateFlowProvider>,
    );

    act(() => {
      getUpdateState()({
        title: "Mutual Aid Mondays",
        communityContext: "Neighborhood",
        selectedCoreValueIds: ["1", "3"],
        coreValuesChipsSnapshot: [
          { id: "1", label: "Trust", state: "selected" },
        ],
        coreValueDetailsByChipId: {
          "1": { meaning: "m", signals: "s" },
        },
        selectedCommunicationMethodIds: ["consensus-decision-making"],
        selectedMembershipMethodIds: ["open"],
        selectedDecisionApproachIds: ["consensus-decision-making"],
        selectedConflictManagementIds: ["mediation"],
      });
    });

    expect(screen.getByTestId("title").textContent).toBe("Mutual Aid Mondays");
    expect(screen.getByTestId("core").textContent).toBe("1,3");
    expect(screen.getByTestId("comm").textContent).toBe(
      "consensus-decision-making",
    );

    act(() => {
      (window as unknown as { __setPin: (s: unknown, v: boolean) => void })
        .__setPin("communication", true);
    });
    expect(screen.getByTestId("pin-method").textContent).toBe("yes");

    act(() => {
      getResetCustomRule()();
    });

    expect(screen.getByTestId("title").textContent).toBe("Mutual Aid Mondays");
    expect(screen.getByTestId("core").textContent).toBe("");
    expect(screen.getByTestId("comm").textContent).toBe("");
    expect(screen.getByTestId("details").textContent).toBe("");
    expect(screen.getByTestId("snapshot").textContent).toBe("");
    expect(screen.getByTestId("pin-method").textContent).toBe("no");
  });

  it("is a no-op when no custom-rule selections were set", () => {
    render(
      <CreateFlowProvider>
        <Harness />
      </CreateFlowProvider>,
    );

    act(() => {
      getUpdateState()({ title: "Just a Community" });
    });

    act(() => {
      getResetCustomRule()();
    });

    expect(screen.getByTestId("title").textContent).toBe("Just a Community");
    expect(screen.getByTestId("core").textContent).toBe("");
  });
});

describe("CreateFlowContext — draft hydration after Save your progress", () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it("loads the stored draft when mirroring turns on, even with the transfer flag", async () => {
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({
        title: "Juniper Street Tenants",
        selectedCommunitySizeIds: ["thirteenToOneHundred"],
        selectedOrganizationTypeIds: ["housing"],
        selectedMaturityIds: ["forming"],
      }),
    );
    window.localStorage.setItem(CREATE_FLOW_TRANSFER_PENDING_KEY, "1");

    const { rerender } = render(
      <CreateFlowProvider enableLocalDraftMirroring={false}>
        <Harness />
      </CreateFlowProvider>,
    );
    rerender(
      <CreateFlowProvider enableLocalDraftMirroring>
        <Harness />
      </CreateFlowProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("title").textContent).toBe(
        "Juniper Street Tenants",
      );
    });
    expect(screen.getByTestId("size").textContent).toBe("thirteenToOneHundred");
    expect(screen.getByTestId("kind").textContent).toBe("housing");
    expect(screen.getByTestId("maturity").textContent).toBe("forming");

    act(() => {
      getUpdateState()({ title: "Juniper Street Tenants Union" });
    });

    await waitFor(() => {
      const stored = JSON.parse(
        window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}",
      ) as Record<string, unknown>;
      expect(stored.title).toBe("Juniper Street Tenants Union");
      expect(stored.selectedCommunitySizeIds).toEqual(["thirteenToOneHundred"]);
      expect(stored.selectedOrganizationTypeIds).toEqual(["housing"]);
      expect(stored.selectedMaturityIds).toEqual(["forming"]);
    });
  });
});

describe("CreateFlowContext — same-tab continue after Save and exit", () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it("shows every saved pick after Continue without a full reload", async () => {
    render(
      <CreateFlowProvider enableLocalDraftMirroring>
        <Harness />
      </CreateFlowProvider>,
    );

    act(() => {
      getUpdateState()(continuedDraft);
    });
    await waitFor(() => {
      expect(screen.getByTestId("core").textContent).toBe("solidarity");
    });

    act(() => {
      getClearState()();
    });
    expect(screen.getByTestId("title").textContent).toBe("");
    expect(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBeNull();

    act(() => {
      seedContinuedDraftLocalStorage(continuedDraft);
    });

    await waitFor(() => {
      expect(screen.getByTestId("title").textContent).toBe("Garden coop");
      expect(screen.getByTestId("core").textContent).toBe("solidarity");
      expect(screen.getByTestId("comm").textContent).toBe("signal");
      expect(screen.getByTestId("details").textContent).toBe("solidarity");
    });

    expect(
      writeAnonymousCreateFlowState({
        currentStep: "final-review",
        previewSurfaceColor: "hsl(12, 50%, 80%)",
      }),
    ).toEqual({ ok: false, reason: "emptier" });
    expect(
      JSON.parse(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toMatchObject({
      title: "Garden coop",
      selectedCoreValueIds: ["solidarity"],
      selectedCommunicationMethodIds: ["signal"],
    });
  });
});

describe("CreateFlowContext — another tab’s draft", () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it("does not let this tab overwrite a newer draft from another tab", async () => {
    render(
      <CreateFlowProvider enableLocalDraftMirroring>
        <Harness />
      </CreateFlowProvider>,
    );

    act(() => {
      getUpdateState()({
        title: "Tab A",
        selectedCoreValueIds: ["solidarity"],
      });
    });
    await waitFor(() => {
      expect(screen.getByTestId("title").textContent).toBe("Tab A");
    });

    act(() => {
      window.localStorage.setItem(
        CREATE_FLOW_ANONYMOUS_KEY,
        JSON.stringify({
          title: "Tab B",
          selectedCoreValueIds: ["accountability"],
        }),
      );
      window.localStorage.setItem(
        CREATE_FLOW_ANONYMOUS_REV_KEY,
        String(Date.now() + 5_000),
      );
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: CREATE_FLOW_ANONYMOUS_KEY,
          newValue: window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY),
        }),
      );
    });

    await waitFor(() => {
      expect(screen.getByTestId("title").textContent).toBe("Tab B");
      expect(screen.getByTestId("core").textContent).toBe("accountability");
    });
  });
});
