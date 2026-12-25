import { useLayoutEffect } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";
import {
  CreateFlowProvider,
  useCreateFlow,
} from "../../app/(app)/create/context/CreateFlowContext";
import { useCommunityCardStep } from "../../app/(app)/create/hooks/useCommunityCardStep";
import type {
  CreateFlowState,
  CreateFlowStep,
} from "../../app/(app)/create/types";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  resetAnonymousDraftWriteTracking,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import { testRouter } from "../mocks/navigation";

const VISIT_KEY = "create-flow-community-card-visit";
const DRAFT = {
  title: "Fern Street Garden",
  communityContext: "We share tools.",
  selectedCommunitySizeIds: ["thirteenToOneHundred"],
  selectedScaleIds: ["local"],
};

type ReturnToCard = ReturnType<typeof useCommunityCardStep>;

let returnToCard: ReturnToCard;
let visit: typeof import("../../app/(app)/create/utils/communityCardVisit");
let change: (_patch: Partial<CreateFlowState>) => void;

const keep = (hook: ReturnToCard, update?: typeof change) => {
  returnToCard = hook;
  if (update) change = update;
};

function Step({ step }: { step: CreateFlowStep }) {
  const { state, updateState } = useCreateFlow();
  const hook = useCommunityCardStep(step, step === "review" ? null : "review");
  useLayoutEffect(() => keep(hook, updateState));
  return (
    <>
      <p data-testid="name">{state.title}</p>
      <p data-testid="description">{state.communityContext}</p>
      <p data-testid="size">{state.selectedCommunitySizeIds?.join()}</p>
      <p data-testid="scale">{state.selectedScaleIds?.join()}</p>
      <p data-testid="logo">{state.communityAvatarUrl}</p>
    </>
  );
}

const text = (id: string) => screen.getByTestId(id).textContent;

async function openStep(step: CreateFlowStep) {
  const at = (shown: CreateFlowStep) => (
    <CreateFlowProvider enableLocalDraftMirroring>
      <Step step={shown} />
    </CreateFlowProvider>
  );
  const { rerender } = renderWithProviders(at(step));
  await waitFor(() => expect(text("name")).toBe(DRAFT.title));
  /** What the browser's Back does: the card is there and nobody asked first. */
  return (shown: CreateFlowStep = "review") => rerender(at(shown));
}

/** The page is gone, and with it everything that was only in memory. */
function unload() {
  const stored = {
    draft: localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)!,
    visit: sessionStorage.getItem(VISIT_KEY)!,
  };
  cleanup();
  visit.forgetCommunityCardVisit();
  resetAnonymousDraftWriteTracking();
  localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, stored.draft);
  sessionStorage.setItem(VISIT_KEY, stored.visit);
}

beforeEach(async () => {
  visit = await import("../../app/(app)/create/utils/communityCardVisit");
  testRouter.push.mockReset();
  localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(DRAFT));
});

afterEach(() => {
  cleanup();
  visit.forgetCommunityCardVisit();
  visit.takeReturnedCommunityCardPart();
  localStorage.clear();
  sessionStorage.clear();
  resetAnonymousDraftWriteTracking();
  vi.restoreAllMocks();
});

describe("a step opened from the community card", () => {
  it("keeps the new answer and goes back to the card", async () => {
    await openStep("community-size");
    act(() =>
      change({ selectedCommunitySizeIds: ["oneHundredToOneHundredK"] }),
    );
    act(() => returnToCard!({ keep: true }));
    expect(text("size")).toBe("oneHundredToOneHundredK");
    expect(testRouter.push.mock.calls).toEqual([["/create/review"]]);
  });

  it("puts back only what this step asks", async () => {
    await openStep("community-context");
    act(() =>
      change({
        communityContext: "We lend tools.",
        selectedScaleIds: ["global"],
      }),
    );
    act(() => returnToCard!({ keep: false }));
    expect(text("description")).toBe(DRAFT.communityContext);
    expect(text("scale")).toBe("global");
    expect(testRouter.push.mock.calls).toEqual([["/create/review"]]);
  });

  it("empties an answer that was not given before", async () => {
    await openStep("community-upload");
    act(() => change({ communityAvatarUrl: "/api/uploads/one" }));
    act(() => returnToCard!({ keep: false }));
    expect(text("logo")).toBe("");
  });

  it("does the same for the browser's Back as for its own", async () => {
    const browserBack = await openStep("community-size");
    act(() =>
      change({ selectedCommunitySizeIds: ["oneHundredToOneHundredK"] }),
    );
    browserBack();
    expect(text("size")).toBe("thirteenToOneHundred");
    expect(visit.takeReturnedCommunityCardPart()).toBe("size");
    expect(testRouter.push).not.toHaveBeenCalled();
  });

  it("leaves a confirmed answer alone once the card is there", async () => {
    const showCard = await openStep("community-size");
    act(() =>
      change({ selectedCommunitySizeIds: ["oneHundredToOneHundredK"] }),
    );
    act(() => returnToCard!({ keep: true }));
    showCard();
    expect(text("size")).toBe("oneHundredToOneHundredK");
  });

  it("keeps the new answer when the person leaves to save", async () => {
    const show = await openStep("community-size");
    act(() =>
      change({ selectedCommunitySizeIds: ["oneHundredToOneHundredK"] }),
    );
    show("community-save");
    show("review");
    expect(text("size")).toBe("oneHundredToOneHundredK");
  });

  it("never puts an empty draft back over the one from the account", async () => {
    localStorage.clear();
    const at = (shown: CreateFlowStep) => (
      <CreateFlowProvider>
        <Step step={shown} />
      </CreateFlowProvider>
    );
    const { rerender } = renderWithProviders(at("community-size"));
    act(() => change(DRAFT));
    rerender(at("review"));
    expect(text("size")).toBe("thirteenToOneHundred");
  });

  it("still knows the earlier answer after a reload", async () => {
    await openStep("community-size");
    act(() =>
      change({ selectedCommunitySizeIds: ["oneHundredToOneHundredK"] }),
    );
    await waitFor(() =>
      expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toContain(
        "oneHundredToOneHundredK",
      ),
    );
    unload();
    vi.resetModules();
    visit = await import("../../app/(app)/create/utils/communityCardVisit");
    expect(visit.readCommunityCardVisit()).toMatchObject({
      step: "community-size",
      before: { selectedCommunitySizeIds: ["thirteenToOneHundred"] },
    });
  });

  it("starts over from the confirmed answer when it is opened again", async () => {
    await openStep("community-size");
    act(() =>
      change({ selectedCommunitySizeIds: ["oneHundredToOneHundredK"] }),
    );
    act(() => returnToCard!({ keep: true }));
    await waitFor(() =>
      expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toContain(
        "oneHundredToOneHundredK",
      ),
    );
    cleanup();
    resetAnonymousDraftWriteTracking();
    await openStep("community-size");
    act(() => returnToCard!({ keep: false }));
    expect(text("size")).toBe("oneHundredToOneHundredK");
  });

  it("is an ordinary step when the card did not open it", () => {
    function Ordinary() {
      const hook = useCommunityCardStep("community-size", null);
      useLayoutEffect(() => keep(hook));
      return null;
    }
    renderWithProviders(
      <CreateFlowProvider>
        <Ordinary />
      </CreateFlowProvider>,
    );
    expect(returnToCard).toBeNull();
    expect(sessionStorage.getItem(VISIT_KEY)).toBeNull();
  });
});
