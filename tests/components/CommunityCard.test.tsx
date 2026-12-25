import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";
import {
  CreateFlowProvider,
  useCreateFlow,
} from "../../app/(app)/create/context/CreateFlowContext";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  resetAnonymousDraftWriteTracking,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import { CommunityReviewScreen } from "../../app/(app)/create/screens/review/CommunityReviewScreen";
import {
  endCommunityCardVisit,
  forgetCommunityCardVisit,
  readCommunityCardVisit,
} from "../../app/(app)/create/utils/communityCardVisit";
import { testRouter } from "../mocks/navigation";

vi.mock("../../lib/create/pendingCommunityAvatarUpload", () => ({
  readPendingCommunityAvatarFile: vi.fn().mockResolvedValue(null),
  storePendingCommunityAvatarFile: vi.fn(),
  clearPendingCommunityAvatarFile: vi.fn(),
}));

const FULL = {
  title: "Garden Club",
  communityContext: "We share tools.",
  communityLocation: "Boulder, Colorado",
  selectedOrganizationTypeIds: ["mutualAid"],
  selectedScaleIds: ["local"],
  selectedCommunitySizeIds: ["thirteenToOneHundred"],
  selectedMaturityIds: ["established"],
  setupTraits: { risky: true, employer: true },
};

function render() {
  return renderWithProviders(
    <CreateFlowProvider enableLocalDraftMirroring>
      <CommunityReviewScreen />
    </CreateFlowProvider>,
  );
}

function openCard(draft: Record<string, unknown>) {
  localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));
  return render();
}

const button = (name: string | RegExp) => screen.findByRole("button", { name });

beforeEach(() => {
  testRouter.push.mockReset();
  testRouter.replace.mockReset();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  forgetCommunityCardVisit();
  resetAnonymousDraftWriteTracking();
});

describe("Community card", () => {
  it("shows every answer on the card with nothing under it", async () => {
    openCard(FULL);
    const card = await screen.findByRole("article");
    for (const text of [
      "Garden Club",
      "We share tools.",
      "Mutual aid",
      "Boulder, Colorado",
      "Works locally",
      "13 to 100 members",
      "Established",
      "Paid work",
      "Physical risk",
    ]) {
      expect(within(card).getByText(text)).toBeInTheDocument();
    }
    expect(screen.queryByRole("button", { name: "Edit Kind" })).toBeNull();
    expect(screen.queryByText("A few more things")).toBeNull();
  });

  it("offers a chip for each answer nobody gave", async () => {
    openCard({ title: "Garden Club" });
    await screen.findByRole("article");
    expect(screen.queryByText("Not answered")).not.toBeInTheDocument();
    const adds = screen.getAllByRole("button", { name: /^Add / });
    // Description, kind, place, scale, size, maturity and setup.
    expect(adds.length).toBeGreaterThanOrEqual(7);
  });

  it.each([
    ["Edit logo", "community-upload"],
    ["Edit name", "community-name"],
    ["Edit description", "community-context"],
    ["Edit place", "community-context"],
    ["Change kind, Mutual aid", "community-structure"],
    ["Add another kind", "community-structure"],
    ["Change where you work, Works locally", "community-structure"],
    ["Change size, 13 to 100 members", "community-size"],
    ["Change stage, Established", "community-structure"],
    ["Change Good to know, Paid work", "setup-questions"],
    ["Add to Good to know", "setup-questions"],
  ])("%s opens the step that asked it", async (name, step) => {
    openCard({
      ...FULL,
      communityAvatarUrl: "/api/uploads/0b7f2c9e-5a52-4d0c-9a34-2f1c2ad8a111",
    });
    await userEvent.click(await button(name));
    expect(testRouter.push.mock.calls).toEqual([
      [`/create/${step}?reviewReturn=review`],
    ]);
  });

  it("has nothing to type in or pick from", async () => {
    openCard(FULL);
    const card = await screen.findByRole("article");
    for (const opener of within(card).getAllByRole("button")) {
      expect(opener).not.toHaveAttribute("aria-haspopup");
      expect(opener).not.toHaveAttribute("aria-expanded");
      await userEvent.click(opener);
    }
    for (const role of ["textbox", "menu", "listbox", "checkbox", "dialog"]) {
      expect(screen.queryByRole(role)).not.toBeInTheDocument();
    }
  });

  it.each([
    ["Edit place", FULL, "Edit place"],
    ["Change size, 13 to 100 members", FULL, "Change size, 13 to 100 members"],
    // The answer that was pressed is gone, or is a chip now.
    [
      "Change Good to know, Physical risk",
      { ...FULL, setupTraits: { employer: true } },
      "Add to Good to know",
    ],
    [
      "Change where you work, Works locally",
      { ...FULL, selectedScaleIds: ["global"] },
      "Change where you work, Works globally",
    ],
    [
      "Add another kind",
      { ...FULL, selectedOrganizationTypeIds: [] },
      "Add a kind",
    ],
  ])("puts focus back after %s", async (pressed, after, focused) => {
    openCard(FULL);
    await userEvent.click(await button(pressed));
    endCommunityCardVisit(readCommunityCardVisit()!.step);
    cleanup();
    resetAnonymousDraftWriteTracking();
    openCard(after);
    expect(await button(focused)).toHaveFocus();
  });

  it("takes no focus when it is opened any other way", async () => {
    openCard(FULL);
    await screen.findByRole("article");
    expect(document.body).toHaveFocus();
  });

  it("does not skip a heading level", async () => {
    openCard(FULL);
    await screen.findByRole("article");
    const levels = screen
      .getAllByRole("heading")
      .map((heading) => Number(heading.tagName.slice(1)));
    levels.forEach((level, index) => {
      expect(level).toBeLessThanOrEqual((levels[index - 1] ?? 0) + 1);
    });
  });
});

describe("Here is your community with no draft", () => {
  it("goes to the start of the flow", async () => {
    render();
    await waitFor(() =>
      expect(testRouter.replace).toHaveBeenCalledWith("/create/informational"),
    );
    expect(
      screen.queryByText("No community in progress yet"),
    ).not.toBeInTheDocument();
  });

  it("stays put when leaving empties the draft", async () => {
    function Leave() {
      const { clearState } = useCreateFlow();
      return <button onClick={() => clearState()}>Leave</button>;
    }
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(FULL));
    renderWithProviders(
      <CreateFlowProvider enableLocalDraftMirroring>
        <CommunityReviewScreen />
        <Leave />
      </CreateFlowProvider>,
    );
    await screen.findByRole("heading", { name: "Garden Club" });
    await userEvent.click(await button("Leave"));
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: "Garden Club" }),
      ).not.toBeInTheDocument(),
    );
    expect(testRouter.replace).not.toHaveBeenCalled();
  });
});
