import { afterEach, describe, expect, it } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";
import { CreateFlowProvider } from "../../app/(app)/create/context/CreateFlowContext";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  resetAnonymousDraftWriteTracking,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import { CoreValuesSelectScreen } from "../../app/(app)/create/screens/select/CoreValuesSelectScreen";
import coreValues from "../../messages/en/create/customRule/coreValues.json";

const DECK_NAMES = coreValues.values.map((value) => value.label);

function openSavedDraft(draft: Record<string, unknown>) {
  localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));
  renderWithProviders(
    <CreateFlowProvider enableLocalDraftMirroring>
      <CoreValuesSelectScreen />
    </CreateFlowProvider>,
  );
}

function valueNamesOnScreen(): string[] {
  return screen
    .getAllByRole("button")
    .filter((button) => button.hasAttribute("aria-pressed"))
    .map((button) => button.textContent ?? "");
}

describe("Core values from a draft saved with older names", () => {
  afterEach(() => {
    localStorage.clear();
    resetAnonymousDraftWriteTracking();
  });

  it("shows the deck's current names in alphabetical order", async () => {
    openSavedDraft({
      title: "Garden coop",
      selectedCoreValueIds: ["contribution"],
      coreValuesChipsSnapshot: [
        { id: "contribution", label: "Meritocracy", state: "selected" },
        { id: "fair-pay", label: "Fair Remuneration", state: "unselected" },
        { id: "own-value", label: "Quiet Hours", state: "unselected" },
      ],
    });

    await screen.findByText("1 of 6 picked");
    const names = valueNamesOnScreen();
    expect(names).not.toContain("Meritocracy");
    expect(names).not.toContain("Fair Remuneration");
    expect(names).toContain("Quiet Hours");
    expect(names.filter((name) => name !== "Quiet Hours")).toEqual(
      [...DECK_NAMES].sort((a, b) =>
        a.localeCompare(b, "en", { sensitivity: "base" }),
      ),
    );
  });

  it("shows Leadership only to a draft that has picked it, with its words", async () => {
    const [retired] = coreValues.retiredValues;
    openSavedDraft({
      title: "Garden coop",
      selectedCoreValueIds: [retired.id],
      coreValuesChipsSnapshot: [
        { id: retired.id, label: retired.label, state: "selected" },
      ],
      coreValueDetailsByChipId: {
        [retired.id]: { meaning: retired.meaning, signals: retired.signals },
      },
    });

    await screen.findByText("1 of 6 picked");
    expect(valueNamesOnScreen()).toHaveLength(DECK_NAMES.length + 1);
    fireEvent.click(screen.getByRole("button", { name: retired.label }));
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent(retired.meaning.slice(0, 40));
    fireEvent.click(within(dialog).getByRole("button", { name: "Deselect" }));

    await screen.findByText("0 of 6 picked");
    expect(valueNamesOnScreen()).not.toContain(retired.label);
  });

  it("does not list Leadership when a saved draft had it unpicked", async () => {
    openSavedDraft({
      title: "Garden coop",
      coreValuesChipsSnapshot: [
        { id: "leadership", label: "Leadership", state: "unselected" },
      ],
    });

    await screen.findByText("0 of 6 picked");
    expect(valueNamesOnScreen()).toHaveLength(74);
    expect(valueNamesOnScreen()).not.toContain("Leadership");
    expect(valueNamesOnScreen()).toContain("Shared leadership");
  });

  it("offers Generate draft on a value that was saved under an older name", async () => {
    openSavedDraft({
      title: "Garden coop",
      coreValuesChipsSnapshot: [
        { id: "fair-pay", label: "Fair Remuneration", state: "unselected" },
      ],
    });

    fireEvent.click(
      await screen.findByRole("button", { name: "Fair pay" }),
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", {
        name: "What does this value mean to your community?",
      }),
    );
    fireEvent.click(
      within(dialog).getByRole("button", { name: /generate draft/i }),
    );
    await waitFor(() => {
      expect(within(dialog).getByRole("textbox")).toHaveValue(
        coreValues.values.find((value) => value.id === "fair-pay")?.meaning,
      );
    });
  });
});
