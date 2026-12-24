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
    .getAllByRole("button", { name: /^(Select|Deselect) / })
    .map((button) =>
      (button.getAttribute("aria-label") ?? "").replace(
        /^(Select|Deselect) /,
        "",
      ),
    );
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

  it("offers Generate draft on a value that was saved under an older name", async () => {
    openSavedDraft({
      title: "Garden coop",
      coreValuesChipsSnapshot: [
        { id: "fair-pay", label: "Fair Remuneration", state: "unselected" },
      ],
    });

    fireEvent.click(
      await screen.findByRole("button", { name: "Select Fair pay" }),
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
