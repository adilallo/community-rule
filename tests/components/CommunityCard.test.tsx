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

function reload() {
  cleanup();
  resetAnonymousDraftWriteTracking();
  return render();
}

function saved(): Record<string, unknown> {
  return JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}");
}

const button = (name: string | RegExp) => screen.findByRole("button", { name });

beforeEach(() => {
  testRouter.push.mockReset();
  testRouter.replace.mockReset();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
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

  it("saves a new name with Enter, returns focus and keeps it after a reload", async () => {
    openCard(FULL);
    await userEvent.click(await button("Edit name"));
    const field = screen.getByRole("textbox");
    expect(field).toHaveFocus();
    await userEvent.clear(field);
    await userEvent.type(field, "Oak Park Commons{Enter}");
    expect(await button("Edit name")).toHaveFocus();
    await waitFor(() => expect(saved().title).toBe("Oak Park Commons"));
    expect(testRouter.push).not.toHaveBeenCalled();
    reload();
    expect(await screen.findByText("Oak Park Commons")).toBeInTheDocument();
  });

  it("starts no new line in the description and stops at 200 characters", async () => {
    openCard({ ...FULL, communityContext: "x".repeat(199) });
    await userEvent.click(await button("Edit description"));
    await userEvent.type(screen.getByRole("textbox"), "yz{Enter}");
    await waitFor(() =>
      expect(saved().communityContext).toBe(`${"x".repeat(199)}y`),
    );
  });

  it("drops the change on Escape and returns focus", async () => {
    openCard(FULL);
    await userEvent.click(await button("Edit place"));
    await userEvent.type(screen.getByRole("textbox"), " and more{Escape}");
    expect(await button("Edit place")).toHaveFocus();
    expect(screen.getByText("Boulder, Colorado")).toBeInTheDocument();
    expect(saved().communityLocation).toBe("Boulder, Colorado");
  });

  it("changes the size from a list that marks the current answer", async () => {
    openCard(FULL);
    await userEvent.click(await button("Change size, 13 to 100 members"));
    const current = document.querySelectorAll(
      '[aria-selected="true"], [aria-checked="true"]',
    );
    expect(current).toHaveLength(1);
    expect(current[0]).toHaveTextContent("13 to 100");
    await userEvent.keyboard("{ArrowUp}{Enter}");
    await waitFor(() =>
      expect(saved().selectedCommunitySizeIds).not.toEqual([
        "thirteenToOneHundred",
      ]),
    );
    expect(await button(/^Change size, /)).toHaveFocus();
    expect(testRouter.push).not.toHaveBeenCalled();
  });

  it("closes a list on Escape with no change", async () => {
    openCard(FULL);
    await userEvent.click(await button("Change size, 13 to 100 members"));
    await userEvent.keyboard("{ArrowUp}{Escape}");
    expect(await button("Change size, 13 to 100 members")).toHaveFocus();
    expect(saved().selectedCommunitySizeIds).toEqual(["thirteenToOneHundred"]);
  });

  it("opens the full list from a setup answer, where unticking removes it", async () => {
    openCard(FULL);
    const chip = "Change Good to know, Physical risk";
    const risk = { name: /^Our work carries physical risk/ };
    expect(screen.queryByRole("button", { name: /^Remove / })).toBeNull();
    await userEvent.click(await button(chip));
    expect(screen.getAllByRole("checkbox")).toHaveLength(6);
    expect(screen.getByRole("checkbox", risk)).toBeChecked();
    await userEvent.click(await button("Done"));
    expect(await button(chip)).toHaveFocus();
    await userEvent.click(await button(chip));
    await userEvent.click(screen.getByRole("checkbox", risk));
    await userEvent.click(await button("Done"));
    expect(screen.queryByText("Physical risk")).not.toBeInTheDocument();
    expect(await button("Add to Good to know")).toHaveFocus();
    expect(screen.getByText("Paid work")).toBeInTheDocument();
    reload();
    expect(await screen.findByText("Paid work")).toBeInTheDocument();
    expect(screen.queryByText("Physical risk")).not.toBeInTheDocument();
  });

  it("adds a second kind and takes it off again", async () => {
    openCard(FULL);
    await userEvent.click(await button("Add another kind"));
    expect(screen.queryByRole("option", { name: "Mutual aid" })).toBeNull();
    await userEvent.click(screen.getByRole("option", { name: "Nonprofit" }));
    expect(await button("Add another kind")).toHaveFocus();
    await waitFor(() =>
      expect(saved().selectedOrganizationTypeIds).toEqual([
        "mutualAid",
        "nonprofit",
      ]),
    );
    await userEvent.click(await button("Remove Nonprofit"));
    expect(await button("Add another kind")).toHaveFocus();
    await waitFor(() =>
      expect(saved().selectedOrganizationTypeIds).toEqual(["mutualAid"]),
    );
  });

  it("changes one of several places of work and keeps the others", async () => {
    openCard({ ...FULL, selectedScaleIds: ["local", "regional"] });
    await userEvent.click(
      await button("Change where you work, Works regionally"),
    );
    await userEvent.click(
      screen.getByRole("option", { name: "Works globally" }),
    );
    expect(await button("Change where you work, Works globally")).toHaveFocus();
    await waitFor(() =>
      expect(saved().selectedScaleIds).toEqual(["local", "global"]),
    );
  });

  it("saves ticked setup answers with Done only", async () => {
    openCard(FULL);
    await userEvent.click(await button("Add to Good to know"));
    await userEvent.click(
      screen.getByRole("checkbox", {
        name: "We pay some people to do our work",
      }),
    );
    await userEvent.keyboard("{Escape}");
    expect(screen.getByText("Paid work")).toBeInTheDocument();
    await userEvent.click(await button("Add to Good to know"));
    await userEvent.click(
      screen.getByRole("checkbox", {
        name: "We pay some people to do our work",
      }),
    );
    await userEvent.click(await button("Done"));
    expect(screen.queryByText("Paid work")).toBeNull();
    expect(screen.getByText("Physical risk")).toBeInTheDocument();
  });

  it("keeps the old name when the field is left empty", async () => {
    openCard(FULL);
    await userEvent.click(await button("Edit name"));
    await userEvent.clear(screen.getByRole("textbox"));
    await userEvent.keyboard("{Enter}");
    expect(
      await screen.findByRole("heading", { name: "Garden Club" }),
    ).toBeInTheDocument();
  });

  it("removes the logo", async () => {
    openCard({
      ...FULL,
      communityAvatarUrl: "/api/uploads/0b7f2c9e-5a52-4d0c-9a34-2f1c2ad8a111",
    });
    expect(
      await screen.findByRole("img", { name: "Garden Club" }),
    ).toBeInTheDocument();
    await userEvent.click(await button("Edit logo"));
    await userEvent.click(
      screen.getByRole("menuitem", { name: "Remove logo" }),
    );
    expect(await button("Add logo")).toHaveFocus();
    expect(screen.queryByRole("img", { name: "Garden Club" })).toBeNull();
    await waitFor(() => expect(saved().communityAvatarUrl).toBeUndefined());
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
      return <button onClick={clearState}>Leave</button>;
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
