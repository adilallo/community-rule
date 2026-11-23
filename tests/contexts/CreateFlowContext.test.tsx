import { afterEach, describe, it, expect } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import {
  CreateFlowProvider,
  useCreateFlow,
} from "../../app/(app)/create/context/CreateFlowContext";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  CREATE_FLOW_TRANSFER_PENDING_KEY,
} from "../../app/(app)/create/utils/anonymousDraftStorage";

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
  } = useCreateFlow();
  (window as unknown as { __updateState: typeof updateState }).__updateState =
    updateState;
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
