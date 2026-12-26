import { afterEach, describe, it, expect } from "vitest";
import { useEffect, type ReactElement } from "react";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import {
  CreateFlowProvider,
  useCreateFlow,
} from "../../app/(app)/create/context/CreateFlowContext";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  CREATE_FLOW_ANONYMOUS_REV_KEY,
  CREATE_FLOW_TRANSFER_PENDING_KEY,
  resetAnonymousDraftWriteTracking,
  writeAnonymousCreateFlowState,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import { CORE_VALUE_DETAILS_STORAGE_KEY } from "../../app/(app)/create/utils/coreValueDetailsLocalStorage";
import { seedContinuedDraftLocalStorage } from "../../app/(app)/create/utils/seedContinuedDraftLocalStorage";
import { CreateFlowTextFieldScreen } from "../../app/(app)/create/screens/text/CreateFlowTextFieldScreen";
import { MessagesProvider } from "../../app/contexts/MessagesContext";
import messages from "../../messages/en/index";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { deckData, recommendDeck } from "../../lib/create/deckRecommend";
import { groupAnswersFromCreateFlowState } from "../../lib/create/groupAnswers";
import { setupTraitsFromTickedIds } from "../../lib/create/setupTraits";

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
      <div data-testid="meanings">
        {Object.values(state.coreValueDetailsByChipId ?? {})
          .map((detail) => detail.meaning)
          .join(",")}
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

function CommunityAnswersProbe() {
  const { state } = useCreateFlow();
  const answers = groupAnswersFromCreateFlowState(state);
  return (
    <>
      <div data-testid="answers">{JSON.stringify(answers)}</div>
      <div data-testid="cards">
        {recommendDeck(deckData("decisionApproaches"), answers)
          .shown.map((card) => card.id)
          .join(",")}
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
    resetAnonymousDraftWriteTracking();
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

  it("rehydrates a seeded draft after the provider was hidden then shown", async () => {
    const first = render(
      <CreateFlowProvider enableLocalDraftMirroring>
        <Harness />
      </CreateFlowProvider>,
    );
    first.unmount();

    act(() => {
      seedContinuedDraftLocalStorage(continuedDraft);
    });

    render(
      <CreateFlowProvider enableLocalDraftMirroring>
        <Harness />
      </CreateFlowProvider>,
    );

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

describe("CreateFlowContext — value details saved under an old number", () => {
  afterEach(() => {
    localStorage.clear();
    resetAnonymousDraftWriteTracking();
  });

  it("keeps one entry per value after a reload, with the draft's own words", async () => {
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({
        title: "Garden coop",
        selectedCoreValueIds: ["28"],
        coreValueDetailsByChipId: {
          "28": { meaning: "Everyone is paid.", signals: "" },
        },
      }),
    );
    localStorage.setItem(
      CORE_VALUE_DETAILS_STORAGE_KEY,
      JSON.stringify({ "28": { meaning: "Older words", signals: "" } }),
    );

    render(
      <CreateFlowProvider enableLocalDraftMirroring>
        <Harness />
      </CreateFlowProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId("core").textContent).toBe("fair-pay");
    });
    expect(screen.getByTestId("details").textContent).toBe("fair-pay");
    expect(screen.getByTestId("meanings").textContent).toBe(
      "Everyone is paid.",
    );
  });
});

/** Like the review step, which picks a card color as soon as it appears. */
function PicksColorOnMount() {
  const { updateState } = useCreateFlow();
  useEffect(() => {
    updateState({ previewSurfaceColor: "hsl(12, 50%, 80%)" });
  }, [updateState]);
  return null;
}

describe("CreateFlowContext — a step that writes as it appears", () => {
  afterEach(() => {
    window.localStorage.clear();
    resetAnonymousDraftWriteTracking();
  });

  it("keeps the stored draft when the step appears as mirroring turns on", async () => {
    const details = { ecology: { meaning: "We tend the soil.", signals: "" } };
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({
        title: "Garden coop",
        selectedCoreValueIds: ["ecology"],
        coreValueDetailsByChipId: details,
      }),
    );
    window.localStorage.setItem(
      CORE_VALUE_DETAILS_STORAGE_KEY,
      JSON.stringify(details),
    );
    const wizard = (sessionKnown: boolean) => (
      <CreateFlowProvider enableLocalDraftMirroring={sessionKnown}>
        <Harness />
        {sessionKnown ? <PicksColorOnMount /> : null}
      </CreateFlowProvider>
    );
    const { rerender } = render(wizard(false));
    rerender(wizard(true));

    await waitFor(() => {
      expect(screen.getByTestId("core").textContent).toBe("ecology");
    });
    expect(screen.getByTestId("title").textContent).toBe("Garden coop");
    expect(
      JSON.parse(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toMatchObject({ title: "Garden coop", selectedCoreValueIds: ["ecology"] });
  });

  it("keeps a changed name over the finished Rule's name the step fills in first", async () => {
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({ title: "Garden farm", communityContext: "We farm." }),
    );
    const wizard = (sessionKnown: boolean) => (
      <CreateFlowProvider enableLocalDraftMirroring={sessionKnown}>
        <Harness />
      </CreateFlowProvider>
    );
    const { rerender } = render(wizard(false));
    act(() => {
      (
        window as unknown as { __updateState: (_u: CreateFlowState) => void }
      ).__updateState({ title: "Garden coop", communityContext: "We grow." });
    });
    rerender(wizard(true));

    await waitFor(() => {
      expect(screen.getByTestId("title").textContent).toBe("Garden farm");
    });
    expect(
      JSON.parse(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}"),
    ).toMatchObject({ title: "Garden farm", communityContext: "We farm." });
  });
});

describe("CreateFlowContext — words typed before the stored draft is read", () => {
  afterEach(() => {
    window.localStorage.clear();
    resetAnonymousDraftWriteTracking();
  });

  const nameStep = (
    <CreateFlowTextFieldScreen
      messageNamespace="create.community.communityName"
      stateField="title"
      maxLength={48}
      required
      autoFocus
    />
  );
  const descriptionStep = (
    <CreateFlowTextFieldScreen
      messageNamespace="create.community.communityContext"
      stateField="communityContext"
      maxLength={200}
      multiline
      locationField
      autoFocus
    />
  );
  const fields = [
    { label: "Community name", field: "title", step: nameStep },
    {
      label: "Community description",
      field: "communityContext",
      step: descriptionStep,
    },
    {
      label: "Where is your community based?",
      field: "communityLocation",
      step: descriptionStep,
    },
  ] as const;
  const storedAnswers = {
    title: "Garden coop",
    communityContext: "We tend a shared garden.",
    communityLocation: "Leeds",
    selectedCoreValueIds: ["ecology"],
  };
  const readStored = () =>
    JSON.parse(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}");

  function openBeforeSessionIsKnown(step: ReactElement) {
    const wizard = (sessionKnown: boolean) => (
      <MessagesProvider messages={messages}>
        <CreateFlowProvider enableLocalDraftMirroring={sessionKnown}>
          <Harness />
          {step}
        </CreateFlowProvider>
      </MessagesProvider>
    );
    const { rerender } = render(wizard(false));
    return () => rerender(wizard(true));
  }

  it.each(fields)(
    "$label: shows the stored value while focused and untouched",
    ({ label, field, step }) => {
      window.localStorage.setItem(
        CREATE_FLOW_ANONYMOUS_KEY,
        JSON.stringify(storedAnswers),
      );
      const readDraft = openBeforeSessionIsKnown(step);
      const input = screen.getByRole("textbox", { name: label });
      act(() => input.focus());
      expect(input).toHaveValue("");
      readDraft();
      expect(input).toHaveFocus();
      expect(input).toHaveValue(storedAnswers[field]);
    },
  );

  it.each(
    fields.flatMap((f) => [
      { ...f, how: "typed", words: ["River"], leaves: false },
      { ...f, how: "typed and left", words: ["River"], leaves: true },
      { ...f, how: "typed and cleared", words: ["River", ""], leaves: false },
      {
        ...f,
        how: "typed, cleared and left",
        words: ["River", ""],
        leaves: true,
      },
    ]),
  )(
    "$label: $how wins over the stored value, and the other answers still arrive",
    async ({ label, field, step, words, leaves }) => {
      window.localStorage.setItem(
        CREATE_FLOW_ANONYMOUS_KEY,
        JSON.stringify(storedAnswers),
      );
      const readDraft = openBeforeSessionIsKnown(step);
      const input = screen.getByRole("textbox", { name: label });
      act(() => input.focus());
      for (const value of words) fireEvent.change(input, { target: { value } });
      if (leaves) act(() => input.blur());
      readDraft();

      const kept = words[words.length - 1];
      expect(input).toHaveValue(kept);
      expect(screen.getByTestId("core").textContent).toBe("ecology");
      await waitFor(() => {
        expect(readStored()).toMatchObject({ ...storedAnswers, [field]: kept });
      });
    },
  );

  it("saves the typed words at once when there is no stored draft", async () => {
    const readDraft = openBeforeSessionIsKnown(nameStep);
    fireEvent.change(screen.getByRole("textbox", { name: "Community name" }), {
      target: { value: "River" },
    });
    readDraft();
    await waitFor(() => {
      expect(readStored()).toMatchObject({ title: "River" });
    });
  });

  it("does not bring the typed words back over a later draft", async () => {
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify(storedAnswers),
    );
    const readDraft = openBeforeSessionIsKnown(nameStep);
    const input = screen.getByRole("textbox", { name: "Community name" });
    fireEvent.change(input, { target: { value: "River" } });
    fireEvent.blur(input);
    readDraft();
    act(() => {
      seedContinuedDraftLocalStorage({ title: "Harbor choir" });
    });
    await waitFor(() => {
      expect(screen.getByTestId("title").textContent).toBe("Harbor choir");
    });
    expect(input).toHaveValue("Harbor choir");
  });
});

describe("CreateFlowContext — another tab’s draft", () => {
  afterEach(() => {
    window.localStorage.clear();
    resetAnonymousDraftWriteTracking();
  });

  it("keeps every community answer and recommends from them after a reload", async () => {
    const wizard = (
      <CreateFlowProvider enableLocalDraftMirroring>
        <Harness />
        <CommunityAnswersProbe />
      </CreateFlowProvider>
    );
    const { unmount } = render(wizard);
    const unanswered = screen.getByTestId("cards").textContent;
    act(() => {
      getUpdateState()({
        title: "River",
        selectedOrganizationTypeIds: ["workersCoop", "mutualAid"],
        selectedScaleIds: ["regional"],
        selectedCommunitySizeIds: ["thirteenToOneHundred"],
        selectedMaturityIds: ["established"],
        setupTraits: setupTraitsFromTickedIds(["employer", "risky"]),
      });
    });
    const answers = screen.getByTestId("answers").textContent;
    const cards = screen.getByTestId("cards").textContent;
    expect(cards).not.toBe(unanswered);
    await waitFor(() => {
      expect(window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toContain(
        "employer",
      );
    });

    unmount();
    resetAnonymousDraftWriteTracking();
    render(wizard);
    await waitFor(() => {
      expect(screen.getByTestId("title").textContent).toBe("River");
    });
    expect(screen.getByTestId("answers").textContent).toBe(answers);
    expect(screen.getByTestId("cards").textContent).toBe(cards);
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

  it("keeps what this tab shows when another tab takes the draft away and only value details are left", async () => {
    render(
      <CreateFlowProvider enableLocalDraftMirroring>
        <Harness />
      </CreateFlowProvider>,
    );
    act(() => {
      getUpdateState()({
        title: "Tern Street Tool Library",
        selectedCoreValueIds: ["solidarity"],
      });
    });
    await waitFor(() => {
      expect(
        window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY),
      ).toContain("Tern Street Tool Library");
    });

    act(() => {
      window.localStorage.setItem(
        CORE_VALUE_DETAILS_STORAGE_KEY,
        JSON.stringify({
          solidarity: { meaning: "We lend first.", signals: "" },
        }),
      );
      window.localStorage.removeItem(CREATE_FLOW_ANONYMOUS_KEY);
      window.dispatchEvent(
        new StorageEvent("storage", {
          key: CREATE_FLOW_ANONYMOUS_KEY,
          newValue: null,
        }),
      );
    });
    await act(async () => {
      await new Promise((resolve) => {
        setTimeout(resolve, 50);
      });
    });

    expect(screen.getByTestId("title").textContent).toBe(
      "Tern Street Tool Library",
    );
    expect(screen.getByTestId("core").textContent).toBe("solidarity");
  });

  it("does not write-loop after one pick when another tab applies the same draft", async () => {
    const writes: string[] = [];
    const originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function setItem(
      key: string,
      value: string,
    ) {
      if (key === CREATE_FLOW_ANONYMOUS_KEY) writes.push(value);
      return originalSetItem.call(this, key, value);
    };

    try {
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
        expect(writes.length).toBeGreaterThan(0);
      });
      const afterPick = writes.length;

      act(() => {
        window.dispatchEvent(
          new StorageEvent("storage", {
            key: CREATE_FLOW_ANONYMOUS_KEY,
            newValue: window.localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY),
          }),
        );
      });

      await waitFor(() => {
        expect(screen.getByTestId("core").textContent).toBe("solidarity");
      });
      await act(async () => {
        await new Promise((resolve) => {
          setTimeout(resolve, 50);
        });
      });

      expect(writes.length - afterPick).toBeLessThan(3);
    } finally {
      Storage.prototype.setItem = originalSetItem;
    }
  });

  it("says the draft has been read in the same paint that shows it", () => {
    const seen: string[] = [];
    function Probe() {
      const { state, draftRead } = useCreateFlow();
      useEffect(() => {
        seen.push(`${draftRead ? "read" : "unread"}:${state.title ?? ""}`);
      });
      return null;
    }
    const page = (sessionKnown: boolean) => (
      <CreateFlowProvider enableLocalDraftMirroring={sessionKnown}>
        <Probe />
      </CreateFlowProvider>
    );
    window.localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      JSON.stringify({ title: "Tern Street Tool Library" }),
    );

    const { rerender } = render(page(false));
    expect(new Set(seen)).toEqual(new Set(["unread:"]));
    rerender(page(true));
    expect(seen.filter((entry) => entry.startsWith("read:"))).not.toContain(
      "read:",
    );
    expect(seen.at(-1)).toBe("read:Tern Street Tool Library");
  });

  it("says the draft has been read when there is none", () => {
    function Probe() {
      return <p>{useCreateFlow().draftRead ? "read" : "unread"}</p>;
    }
    render(
      <CreateFlowProvider enableLocalDraftMirroring>
        <Probe />
      </CreateFlowProvider>,
    );
    expect(screen.getByText("read")).toBeInTheDocument();
  });
});
