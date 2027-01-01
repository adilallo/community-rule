import { afterEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { mockReducedMotion } from "../utils/reducedMotion";
import { renderWithProviders } from "../utils/test-utils";
import { CreateFlowProvider } from "../../app/(app)/create/context/CreateFlowContext";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  resetAnonymousDraftWriteTracking,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import LiveRegions from "../../app/_components/LiveRegions";
import { CoreValuesSelectScreen } from "../../app/(app)/create/screens/select/CoreValuesSelectScreen";
import { coreValuePresetFor } from "../../lib/create/finalReviewChipPresets";
import coreValues from "../../messages/en/create/customRule/coreValues.json";
import earlier from "../fixtures/earlierLibraryWords.json";

const search = vi.hoisted(() => ({ value: "" }));
vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useSearchParams: () => new URLSearchParams(search.value),
}));

const MEANING_ROW = "What does this value mean to your community?";
const SIGNALS_ROW = "Signals of violation";
const EARLIER_ADAPTABILITY = earlier.valueMeanings.adaptability;
const SIX = coreValues.values.slice(0, 6);
const SEVENTH = coreValues.values[6];

function openValues(draft: Record<string, unknown> = {}) {
  localStorage.setItem(
    CREATE_FLOW_ANONYMOUS_KEY,
    JSON.stringify({ title: "Garden coop", ...draft }),
  );
  return renderWithProviders(
    <CreateFlowProvider enableLocalDraftMirroring>
      <CoreValuesSelectScreen />
    </CreateFlowProvider>,
  );
}

function reload() {
  cleanup();
  resetAnonymousDraftWriteTracking();
  return renderWithProviders(
    <CreateFlowProvider enableLocalDraftMirroring>
      <CoreValuesSelectScreen />
    </CreateFlowProvider>,
  );
}

function savedPicks(): string[] {
  const raw = localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}";
  return JSON.parse(raw).selectedCoreValueIds ?? [];
}

function valueNames(): string[] {
  return screen
    .getAllByRole("button")
    .filter((button) => button.hasAttribute("aria-pressed"))
    .map((chip) => chip.textContent ?? "");
}

async function openValue(name: string) {
  await userEvent.click(await screen.findByRole("button", { name }));
  return screen.findByRole("dialog");
}

afterEach(() => {
  search.value = "";
  mockReducedMotion(true);
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  resetAnonymousDraftWriteTracking();
});

describe("Opening a value picks nothing", () => {
  it("leaves the picks alone while the dialog is open and after a reload", async () => {
    openValues();
    await openValue("Accountability");
    // The draft is written to the browser on a short delay.
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(savedPicks()).toEqual([]);

    reload();
    expect(await screen.findByText("0 of 6 picked")).toBeInTheDocument();
  });

  it("keeps the saved picks in order when Close leaves a new value", async () => {
    openValues({ selectedCoreValueIds: ["consensus", "agency"] });
    const dialog = await openValue("Accountability");
    expect(screen.getByText("2 of 6 picked")).toBeInTheDocument();
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Close" }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(savedPicks()).toEqual(["consensus", "agency"]);
  });

  it("keeps a value added with Add to Rule after a reload", async () => {
    openValues();
    const dialog = await openValue("Accountability");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Add to Rule" }),
    );
    await waitFor(() => expect(savedPicks()).toEqual(["accountability"]));
    reload();
    expect(await screen.findByText("1 of 6 picked")).toBeInTheDocument();
  });
});

describe("Values row", () => {
  it("shows the count, Search and Write a value, and no other add control", async () => {
    openValues();
    expect(await screen.findByText("0 of 6 picked")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Write a value" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1 }).parentElement,
    ).toHaveTextContent(/^Choose up to six core values$/);
    expect(screen.queryByText("add your own")).not.toBeInTheDocument();
    expect(screen.queryByText("Add your own value")).not.toBeInTheDocument();
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
  });

  it("finds a value by any part of its name and offers the typed word last", async () => {
    openValues();
    await userEvent.click(
      await screen.findByRole("button", { name: "Search" }),
    );
    const field = screen.getByRole("searchbox");
    expect(field).toHaveFocus();
    const before = valueNames();
    expect(before).toHaveLength(coreValues.values.length);

    await userEvent.type(field, "rest");
    expect(valueNames()).toEqual(["Restorative justice"]);
    expect(
      screen.getByRole("button", { name: "Add “rest”" }),
    ).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("status")
        .some((node) => /\b1\b/.test(node.textContent ?? "")),
    ).toBe(true);
  });

  it("hides the add chip for a name that is already a value", async () => {
    openValues();
    await userEvent.click(
      await screen.findByRole("button", { name: "Search" }),
    );
    await userEvent.type(screen.getByRole("searchbox"), "trust");
    expect(valueNames()).toContain("Trust");
    expect(
      screen.queryByRole("button", { name: /^Add “/ }),
    ).not.toBeInTheDocument();
  });

  it("says so when nothing matches", async () => {
    openValues();
    await userEvent.click(
      await screen.findByRole("button", { name: "Search" }),
    );
    await userEvent.type(screen.getByRole("searchbox"), "zzzz");
    expect(screen.getByText("No match in the list.")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Add “zzzz”" }),
    ).toBeInTheDocument();
  });

  it("clears the search and returns focus to Search on Escape", async () => {
    openValues();
    await userEvent.click(
      await screen.findByRole("button", { name: "Search" }),
    );
    await userEvent.type(screen.getByRole("searchbox"), "rest{Escape}");
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Search" })).toHaveFocus();
    expect(valueNames()).toHaveLength(coreValues.values.length);
  });
});

describe("Write a value", () => {
  async function write(name: string) {
    await userEvent.click(
      await screen.findByRole("button", { name: "Write a value" }),
    );
    const field = screen.getByPlaceholderText("Name the value");
    expect(field).toHaveFocus();
    await userEvent.type(field, `${name}{Enter}`);
    return screen.findByRole("dialog");
  }

  it("puts a value left with Keep in the list, not picked", async () => {
    openValues();
    const dialog = await write("Tool care");
    await userEvent.click(
      within(dialog).getByRole("button", { name: MEANING_ROW }),
    );
    await userEvent.type(
      within(dialog).getByRole("textbox"),
      "We mend what we borrow",
    );
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await userEvent.keyboard("{Escape}");
    await userEvent.click(await screen.findByRole("button", { name: "Keep" }));
    expect(
      await screen.findByRole("button", { name: "Tool care", pressed: false }),
    ).toBeInTheDocument();
    expect(screen.getByText("0 of 6 picked")).toBeInTheDocument();
    expect(await openValue("Tool care")).toHaveTextContent(
      "We mend what we borrow",
    );
  });

  it("opens the value dialog with the typed name and picks it first", async () => {
    openValues({ selectedCoreValueIds: ["accountability"] });
    const dialog = await write("Rest");
    expect(
      within(dialog).getByRole("heading", { name: "Rest" }),
    ).toBeInTheDocument();
    expect(savedPicks()).toEqual(["accountability"]);

    await userEvent.click(
      within(dialog).getByRole("button", { name: "Add to Rule" }),
    );
    await waitFor(() =>
      expect(screen.getByText("2 of 6 picked")).toBeInTheDocument(),
    );
    expect(valueNames()[0]).toBe("Rest");
    await waitFor(() => expect(savedPicks()).toHaveLength(2));

    reload();
    expect(await screen.findByText("2 of 6 picked")).toBeInTheDocument();
    expect(valueNames()[0]).toBe("Rest");
  });

  it("adds nothing when the new value is cancelled", async () => {
    openValues();
    const dialog = await write("Rest");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Close" }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(valueNames()).not.toContain("Rest");
    expect(savedPicks()).toEqual([]);
  });

  it("opens the value already in the list instead of a second one", async () => {
    openValues();
    const dialog = await write("  accountability ");
    expect(
      within(dialog).getByRole("heading", { name: "Accountability" }),
    ).toBeInTheDocument();
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Add to Rule" }),
    );
    await waitFor(() => expect(savedPicks()).toEqual(["accountability"]));
  });
});

describe("After the dialog", () => {
  it("closes the field and moves focus to the value just written", async () => {
    openValues();
    await userEvent.click(
      await screen.findByRole("button", { name: "Write a value" }),
    );
    await userEvent.type(
      screen.getByPlaceholderText("Name the value"),
      "Rest{Enter}",
    );
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Add to Rule" }),
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Rest" })).toHaveFocus(),
    );
    expect(
      screen.queryByPlaceholderText("Name the value"),
    ).not.toBeInTheDocument();
  });

  it("fills the chip and changes the count together, once the dialog is closed", async () => {
    mockReducedMotion(false);
    openValues();
    const dialog = await openValue("Accountability");
    vi.useFakeTimers();
    try {
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Add to Rule" }),
      );
      const chip = screen.getByRole("button", { name: "Accountability" });
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(chip).toHaveAttribute("aria-pressed", "false");
      expect(screen.getByText("0 of 6 picked")).toBeInTheDocument();

      act(() => vi.advanceTimersByTime(100));
      expect(chip).toHaveAttribute("aria-pressed", "true");
      expect(chip).toHaveClass("motion-change");
      expect(screen.getByText("1 of 6 picked")).toHaveClass("motion-fade");
    } finally {
      vi.useRealTimers();
      mockReducedMotion(true);
    }
  });

  it("keeps the typed name when a new value is cancelled", async () => {
    openValues();
    await userEvent.click(
      await screen.findByRole("button", { name: "Search" }),
    );
    await userEvent.type(screen.getByRole("searchbox"), "rest");
    await userEvent.click(screen.getByRole("button", { name: "Add “rest”" }));
    const dialog = await screen.findByRole("dialog");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Close" }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("searchbox")).toHaveValue("rest");
  });

  it("keeps a written value in the list when it is deselected", async () => {
    openValues({
      selectedCoreValueIds: ["own"],
      coreValuesChipsSnapshot: [
        { id: "own", label: "Rest", state: "selected" },
      ],
      coreValueDetailsByChipId: {
        own: { meaning: "We stop on Sundays.", signals: "" },
      },
    });
    let dialog = await openValue("Rest");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Deselect" }),
    );
    await waitFor(() =>
      expect(screen.getByText("0 of 6 picked")).toBeInTheDocument(),
    );
    const chip = screen.getByRole("button", { name: "Rest", pressed: false });
    await waitFor(() => expect(chip).toHaveFocus());
    dialog = await openValue("Rest");
    expect(within(dialog).getByText("We stop on Sundays.")).toBeInTheDocument();
  });

  async function openSavedAdaptability(
    words: { meaning?: string; signals?: string },
    row: string,
  ) {
    openValues({
      selectedCoreValueIds: ["adaptability"],
      coreValueDetailsByChipId: {
        adaptability: { meaning: "", signals: "", ...words },
      },
    });
    const dialog = await openValue("Adaptability");
    await userEvent.click(within(dialog).getByRole("button", { name: row }));
    return within(dialog).getByRole("textbox");
  }

  it("keeps a first draft saved with the library's earlier words, and still calls it a first draft", async () => {
    const field = await openSavedAdaptability(
      { meaning: EARLIER_ADAPTABILITY },
      MEANING_ROW,
    );
    expect(field).toHaveValue(EARLIER_ADAPTABILITY);
    expect(field).toHaveAccessibleDescription(/^A first draft\./);
    await userEvent.type(field, " On Sundays.");
    expect(field).toHaveAccessibleDescription(
      /^These are your community’s words\./,
    );
  });

  it.each([
    [
      "changed inside the parentheses of the earlier last sentence",
      EARLIER_ADAPTABILITY.replace(
        "keeping our word",
        "keeping our weekly meeting",
      ),
    ],
    [
      "changed in the earlier last sentence",
      EARLIER_ADAPTABILITY.replace("with Reliability", "with our own habits"),
    ],
    [
      "ending in another value's earlier last sentence",
      `${coreValuePresetFor("adaptability").meaning}${earlier.valueMeanings.agency.slice(
        coreValuePresetFor("agency").meaning.length,
      )}`,
    ],
  ])("calls a meaning %s the community's words", async (_case, meaning) => {
    const changed = await openSavedAdaptability({ meaning }, MEANING_ROW);
    expect(meaning).not.toBe(EARLIER_ADAPTABILITY);
    expect(changed).toHaveValue(meaning);
    expect(changed).toHaveAccessibleDescription(
      /^These are your community’s words\./,
    );
  });

  it("does not take the earlier last sentence for the library's in the signals", async () => {
    const lastSentence = EARLIER_ADAPTABILITY.slice(
      coreValuePresetFor("adaptability").meaning.length,
    );
    const field = await openSavedAdaptability(
      { signals: coreValuePresetFor("adaptability").signals + lastSentence },
      SIGNALS_ROW,
    );
    expect(field).toHaveAccessibleDescription(
      /^These are your community’s words\./,
    );
  });

  it("adds a duplicate only with Add to Rule", async () => {
    openValues({ selectedCoreValueIds: ["accountability"] });
    const dialog = await openValue("Accountability");
    await userEvent.click(
      within(dialog).getByRole("button", { name: "Value options" }),
    );
    await userEvent.click(screen.getByRole("menuitem", { name: "Make a copy" }));
    expect(savedPicks()).toEqual(["accountability"]);
    await userEvent.click(
      await screen.findByRole("button", { name: "Add to Rule" }),
    );
    expect(await screen.findByText("2 of 6 picked")).toBeInTheDocument();
    expect(valueNames()[0]).toMatch(/^Accountability.+/);
  });
});

describe("Order", () => {
  const draft = { selectedCoreValueIds: ["trust", "consensus"] };

  it("keeps deck values in alphabetical order the first time", async () => {
    openValues(draft);
    await screen.findByText("2 of 6 picked");
    expect(valueNames()[0]).toBe("Accessibility");
  });

  it("puts a template's values first, in the template's order", async () => {
    openValues({
      selectedCoreValueIds: ["consensus", "community-care", "horizontalism"],
      pendingTemplateAction: { slug: "consensus", mode: "customize" },
    });
    await screen.findByText("3 of 6 picked");
    expect(valueNames().slice(0, 4)).toEqual([
      "Consensus",
      "Community care",
      "Horizontalism",
      "Accessibility",
    ]);
  });

  it("puts the picks first when the step is opened from Edit your Rule", async () => {
    search.value = "reviewReturn=edit-rule";
    openValues(draft);
    await screen.findByText("2 of 6 picked");
    expect(valueNames().slice(0, 3)).toEqual([
      "Trust",
      "Consensus",
      "Accessibility",
    ]);
  });
});

describe("Values suggested for a kind of community", () => {
  const MUTUAL_AID = {
    selectedOrganizationTypeIds: ["mutualAid"],
    selectedCommunitySizeIds: ["sixteenToFifty"],
  };
  const SUGGESTED = "Suggested for your kind of community";
  const OTHERS = "All other values";
  const namesIn = (list: string) =>
    within(screen.getByRole("list", { name: list }))
      .getAllByRole("button")
      .map((chip) => chip.textContent);
  const headings = () =>
    screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent);

  it("puts six values under their own heading and every other value once below", async () => {
    openValues(MUTUAL_AID);
    await screen.findByRole("heading", { name: SUGGESTED });
    expect(headings()).toEqual([SUGGESTED, OTHERS]);
    expect(namesIn(SUGGESTED)).toEqual([
      "Community care",
      "Consensus",
      "Direct action",
      "Horizontalism",
      "Mutual aid",
      "Solidarity",
    ]);
    expect(namesIn(OTHERS)[0]).toBe("Accessibility");
    expect(new Set(valueNames()).size).toBe(coreValues.values.length);
    expect(valueNames()).toHaveLength(coreValues.values.length);
  });

  it("picks none of them", async () => {
    openValues(MUTUAL_AID);
    await screen.findByRole("heading", { name: SUGGESTED });
    expect(screen.getByText("0 of 6 picked")).toBeInTheDocument();
    expect(screen.queryAllByRole("button", { pressed: true })).toEqual([]);
  });

  it("leaves Consensus out from 51 members", async () => {
    openValues({
      ...MUTUAL_AID,
      selectedCommunitySizeIds: ["fiftyOneToOneHundred"],
    });
    await screen.findByRole("heading", { name: SUGGESTED });
    expect(namesIn(SUGGESTED)).toEqual([
      "Community care",
      "Direct action",
      "Horizontalism",
      "Mutual aid",
      "Solidarity",
    ]);
    expect(namesIn(OTHERS)).toContain("Consensus");
  });

  it("suggests the values for Other when the main kind is typed", async () => {
    openValues({
      ...MUTUAL_AID,
      selectedOrganizationTypeIds: ["own-kind"],
      communityStructureChipSnapshots: {
        organizationTypes: [
          { id: "own-kind", label: "Bike kitchen", state: "selected" },
        ],
      },
    });
    await screen.findByRole("heading", { name: SUGGESTED });
    expect(namesIn(SUGGESTED)).toEqual([
      "Accountability",
      "Inclusion",
      "Participation",
      "Respect",
      "Transparency",
      "Trust",
    ]);
  });

  it("shows one list without headings when no kind is picked", async () => {
    openValues();
    await screen.findByText("0 of 6 picked");
    expect(headings()).toEqual([]);
    expect(valueNames()[0]).toBe("Accessibility");
  });

  it("searches both lists as one", async () => {
    openValues(MUTUAL_AID);
    await userEvent.click(
      await screen.findByRole("button", { name: "Search" }),
    );
    expect(headings()).toEqual([SUGGESTED, OTHERS]);
    await userEvent.type(screen.getByRole("searchbox"), "care");
    expect(headings()).toEqual([]);
    expect(valueNames()).toContain("Community care");
  });
});

describe("Undo after Deselect", () => {
  const OWN = {
    selectedCoreValueIds: ["trust", "own", "agency"],
    coreValuesChipsSnapshot: [
      { id: "trust", label: "Trust", state: "selected" },
      { id: "own", label: "Rest", state: "selected" },
      { id: "agency", label: "Agency", state: "selected" },
    ],
    coreValueDetailsByChipId: {
      trust: { meaning: "We say so.", signals: "" },
      own: { meaning: "We stop on Sundays.", signals: "" },
    },
  };
  const press = (name: string) =>
    userEvent.click(screen.getByRole("button", { name }));
  const undo = () => screen.queryByRole("button", { name: "Undo" });

  async function deselect(name: string) {
    await openValue(name);
    await press("Deselect");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  }

  function storedDraft() {
    return JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}");
  }

  it.each(["Trust", "Rest"])(
    "puts %s back in its place with its words and gives it the focus",
    async (name) => {
      openValues(OWN);
      await screen.findByText("3 of 6 picked");
      const before = valueNames();
      await deselect(name);
      expect(screen.getByText("2 of 6 picked")).toBeInTheDocument();
      expect(
        screen.getByText(`${name} was removed from your Rule.`),
      ).toBeInTheDocument();

      await press("Undo");
      expect(screen.getByText("3 of 6 picked")).toBeInTheDocument();
      expect(screen.getByRole("button", { name, pressed: true })).toHaveFocus();
      expect(undo()).not.toBeInTheDocument();
      expect(valueNames()).toEqual(before);
      await waitFor(() => expect(storedDraft()).toMatchObject(OWN));
    },
  );

  it("puts back Leadership, which the list no longer offers", async () => {
    const draft = {
      selectedCoreValueIds: ["trust", "leadership", "agency"],
      coreValueDetailsByChipId: {
        leadership: { meaning: "We take turns.", signals: "" },
      },
    };
    openValues(draft);
    await screen.findByText("3 of 6 picked");
    const before = valueNames();
    await deselect("Leadership");
    expect(valueNames()).toEqual(before.filter((name) => name !== "Leadership"));

    await press("Undo");
    expect(
      screen.getByRole("button", { name: "Leadership", pressed: true }),
    ).toHaveFocus();
    expect(valueNames()).toEqual(before);
    await waitFor(() => expect(storedDraft()).toMatchObject(draft));
  });

  it("brings back words that were not saved, also after a reload", async () => {
    openValues(OWN);
    const dialog = await openValue("Rest");
    await userEvent.click(
      within(dialog).getByRole("button", { name: MEANING_ROW }),
    );
    fireEvent.change(within(dialog).getByRole("textbox"), {
      target: { value: "We stop on Mondays." },
    });
    await press("Save");
    await press("Deselect");
    await press("Undo");
    await waitFor(() => expect(storedDraft()).toMatchObject(OWN));

    reload();
    const opened = await openValue("Rest");
    expect(within(opened).getByText("We stop on Mondays.")).toBeInTheDocument();
    await press("Close");
    await userEvent.click(await screen.findByRole("button", { name: "Keep" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(storedDraft().coreValueDetailsByChipId.own.meaning).toBe(
      "We stop on Sundays.",
    );
    const again = await openValue("Rest");
    expect(within(again).getByText("We stop on Mondays.")).toBeInTheDocument();
    await press("Save");
    await waitFor(() =>
      expect(storedDraft().coreValueDetailsByChipId.own.meaning).toBe(
        "We stop on Mondays.",
      ),
    );
  });

  it("drops the unsaved words without Undo", async () => {
    openValues(OWN);
    const dialog = await openValue("Rest");
    await userEvent.click(
      within(dialog).getByRole("button", { name: MEANING_ROW }),
    );
    fireEvent.change(within(dialog).getByRole("textbox"), {
      target: { value: "We stop on Mondays." },
    });
    await press("Save");
    await press("Deselect");
    const opened = await openValue("Rest");
    expect(within(opened).getByText("We stop on Sundays.")).toBeInTheDocument();
  });

  it("stays while another value is open, and goes away once six are picked again", async () => {
    openValues({ selectedCoreValueIds: SIX.map((value) => value.id) });
    await screen.findByText("6 of 6 picked");
    await deselect(SIX[2].label);
    await openValue(SEVENTH.label);
    await press("Close");
    expect(undo()).toBeInTheDocument();
    await openValue(SEVENTH.label);
    await press("Add to Rule");
    expect(await screen.findByText("6 of 6 picked")).toBeInTheDocument();
    expect(undo()).not.toBeInTheDocument();
  });

  it("goes away when the same value is picked again", async () => {
    openValues(OWN);
    await deselect("Trust");
    await openValue("Trust");
    await press("Add to Rule");
    expect(await screen.findByText("3 of 6 picked")).toBeInTheDocument();
    expect(undo()).not.toBeInTheDocument();
  });

  it("loses its fill at once and gets it back with a fade", async () => {
    openValues(OWN);
    await deselect("Trust");
    const chip = () => screen.getByRole("button", { name: "Trust" });
    expect(chip()).toHaveClass("!transition-none");
    expect(screen.getByRole("button", { name: "Agency" })).not.toHaveClass(
      "!transition-none",
    );
    await press("Undo");
    expect(chip()).not.toHaveClass("!transition-none");
    expect(screen.getByText("3 of 6 picked")).toBeInTheDocument();
  });

  it("offers Undo only for the last of two", async () => {
    openValues(OWN);
    await deselect("Trust");
    await deselect("Agency");
    expect(
      screen.queryByText("Trust was removed from your Rule."),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText("Agency was removed from your Rule."),
    ).toBeInTheDocument();
    await press("Undo");
    await waitFor(() => expect(savedPicks()).toEqual(["own", "agency"]));
  });

  it("ends a search that hides the value, and keeps one that shows it", async () => {
    openValues(OWN);
    await deselect("Trust");
    await press("Search");
    await userEvent.type(screen.getByRole("searchbox"), "tru");
    await press("Undo");
    expect(screen.getByRole("searchbox")).toHaveValue("tru");
    expect(screen.getByRole("button", { name: "Trust" })).toHaveFocus();

    await deselect("Trust");
    await userEvent.clear(screen.getByRole("searchbox"));
    await userEvent.type(screen.getByRole("searchbox"), "agency");
    await press("Undo");
    expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Trust" })).toHaveFocus();
  });
});

describe("Six picked", () => {
  const BRIGHT = "text-[color:var(--color-content-default-brand-primary)]";
  const LIMIT_SENTENCE = coreValues.tools.limitReached;
  const seventh = () => screen.getByRole("button", { name: SEVENTH.label });

  it("turns off the other chips and Write a value, and still opens a picked one", async () => {
    openValues({ selectedCoreValueIds: SIX.map((value) => value.id) });
    expect(await screen.findByText("6 of 6 picked")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Write a value" }),
    ).toBeDisabled();
    expect(seventh()).toHaveAttribute("aria-disabled", "true");
    expect(screen.queryByText(LIMIT_SENTENCE)).not.toBeInTheDocument();
    expect(await openValue(SIX[0].label)).toBeInTheDocument();
  });

  it("answers a press on another chip with the count and a spoken sentence only", async () => {
    openValues({ selectedCoreValueIds: SIX.map((value) => value.id) });
    renderWithProviders(<LiveRegions />);
    const count = (await screen.findByText("6 of 6 picked")).parentElement;
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      fireEvent.click(seventh());
      expect(count).toHaveClass(BRIGHT);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      act(() => vi.advanceTimersByTime(900));
      expect(screen.getByText(LIMIT_SENTENCE).parentElement).toHaveClass(
        "sr-only",
      );

      fireEvent.click(seventh());
      act(() => vi.advanceTimersByTime(900));
      expect(count).toHaveClass(BRIGHT);
      act(() => vi.advanceTimersByTime(100));
      expect(count).not.toHaveClass(BRIGHT);
    } finally {
      vi.useRealTimers();
    }
  });

  it("dims the others a moment after the sixth goes in", async () => {
    openValues({
      selectedCoreValueIds: SIX.slice(0, 5).map((value) => value.id),
    });
    const dialog = await openValue(SIX[5].label);
    mockReducedMotion(false);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Add to Rule" }),
      );
      fireEvent.click(seventh());
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      act(() => vi.advanceTimersByTime(100));
      expect(screen.getByText("6 of 6 picked")).toBeInTheDocument();
      act(() => vi.advanceTimersByTime(99));
      expect(seventh()).not.toHaveAttribute("aria-disabled");
      fireEvent.click(seventh());
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      act(() => vi.advanceTimersByTime(1));
      expect(seventh()).toHaveAttribute("aria-disabled", "true");
      expect(
        screen.getByRole("button", { name: "Write a value" }),
      ).toBeDisabled();
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("Seven picked, from a copied Rule", () => {
  it("shows all seven, and saving one keeps the other six", async () => {
    const seven = [...SIX, SEVENTH];
    const ids = seven.map((value) => value.id);
    openValues({
      selectedCoreValueIds: ids,
      coreValuesChipsSnapshot: seven.map(({ id, label }) => ({
        id,
        label,
        state: "selected",
      })),
    });
    for (const { label } of seven) {
      expect(
        await screen.findByRole("button", { name: label }),
      ).toHaveAttribute("aria-pressed", "true");
    }

    const dialog = await openValue(SEVENTH.label);
    await userEvent.click(
      within(dialog).getByRole("button", { name: MEANING_ROW }),
    );
    fireEvent.change(within(dialog).getByRole("textbox"), {
      target: { value: "We own up." },
    });
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toContain(
        "We own up.",
      ),
    );
    expect(savedPicks()).toEqual(ids);
  });
});

describe("Value steps", () => {
  const picked = {
    selectedCoreValueIds: ["accountability"],
    coreValueDetailsByChipId: {
      accountability: { meaning: "We own up.", signals: "" },
    },
  };

  it("returns to the value dialog from the meaning step", async () => {
    openValues();
    const dialog = await openValue("Accountability");
    await userEvent.click(
      within(dialog).getByRole("button", { name: MEANING_ROW }),
    );
    fireEvent.change(within(dialog).getByRole("textbox"), {
      target: { value: "We own up." },
    });
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    const after = screen.getByRole("dialog");
    expect(within(after).getByText("We own up.")).toBeInTheDocument();
    expect(
      within(after).getByRole("button", { name: SIGNALS_ROW }),
    ).toBeInTheDocument();
    expect(savedPicks()).toEqual([]);
  });

  it("asks before Escape throws away changed words, then puts them back", async () => {
    openValues(picked);
    const dialog = await openValue("Accountability");
    await userEvent.click(within(dialog).getByText("We own up."));
    fireEvent.change(within(dialog).getByRole("textbox"), {
      target: { value: "Something else." },
    });
    await userEvent.keyboard("{Escape}");
    await userEvent.click(await screen.findByRole("button", { name: "Discard" }));

    await waitFor(() =>
      expect(screen.getByText("We own up.")).toBeInTheDocument(),
    );
    expect(screen.queryByText("Something else.")).not.toBeInTheDocument();
  });

  it("returns focus to the row that opened the step", async () => {
    openValues(picked);
    const dialog = await openValue("Accountability");
    const row = () =>
      within(screen.getByRole("dialog")).getByRole("button", {
        name: SIGNALS_ROW,
      });
    await userEvent.click(row());
    expect(within(dialog).getByRole("textbox")).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await waitFor(() => expect(row()).toHaveFocus());
  });

  it("comes back to the same place in the list from a step", async () => {
    openValues(picked);
    const dialog = await openValue("Accountability");
    const row = () => within(dialog).getByRole("button", { name: SIGNALS_ROW });
    const box = (part: HTMLElement) =>
      part.closest<HTMLElement>(".overflow-y-auto")!;
    box(row()).scrollTop = 90;
    await userEvent.click(row());
    expect(box(within(dialog).getByRole("textbox")).scrollTop).toBe(0);
    await userEvent.type(within(dialog).getByRole("textbox"), "We hide it.");
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(box(row()).scrollTop).toBe(90);
    expect(row()).toHaveFocus();
  });

  it("keeps focus in the field after Generate draft", async () => {
    openValues();
    const dialog = await openValue("Accountability");
    await userEvent.click(
      within(dialog).getByRole("button", { name: SIGNALS_ROW }),
    );
    await userEvent.click(
      within(dialog).getByRole("button", { name: /generate draft/i }),
    );
    await waitFor(() =>
      expect(within(dialog).getByRole("textbox")).toHaveFocus(),
    );
  });

  async function changeMeaning() {
    openValues(picked);
    const dialog = await openValue("Accountability");
    await userEvent.click(
      within(dialog).getByRole("button", { name: MEANING_ROW }),
    );
    expect(
      within(dialog).queryByRole("button", { name: "Save" }),
    ).not.toBeInTheDocument();
    fireEvent.change(within(dialog).getByRole("textbox"), {
      target: { value: "Something else." },
    });
    expect(
      within(dialog).queryByRole("button", { name: "Cancel" }),
    ).not.toBeInTheDocument();
    return dialog;
  }

  function savedMeaning(): string {
    const raw = localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}";
    return JSON.parse(raw).coreValueDetailsByChipId.accountability.meaning;
  }

  it("returns to a picked value's dialog on Save, and writes nothing until its own Save", async () => {
    const dialog = await changeMeaning();
    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(within(dialog).getByText("Something else.")).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Deselect" }),
    ).toBeInTheDocument();
    expect(savedMeaning()).toBe("We own up.");

    await userEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(savedMeaning()).toBe("Something else."));
  });

  it.each([
    [
      "the back arrow",
      () =>
        userEvent.click(
          screen.getByRole("button", { name: "Back to Accountability" }),
        ),
    ],
    [
      "browser Back",
      async () => {
        fireEvent.popState(window);
      },
    ],
  ])(
    "asks when %s leaves a changed step, and goes back to the rows with the words on Keep",
    async (_way, leave) => {
      const dialog = await changeMeaning();
      await leave();
      await userEvent.click(
        await screen.findByRole("button", { name: "Keep" }),
      );
      expect(
        within(dialog).getByRole("button", { name: MEANING_ROW }),
      ).toBeInTheDocument();
      expect(within(dialog).getByText("Something else.")).toBeInTheDocument();
      expect(savedMeaning()).toBe("We own up.");
    },
  );

  it("drops only the step's words on Discard", async () => {
    const dialog = await changeMeaning();
    await userEvent.click(
      screen.getByRole("button", { name: "Back to Accountability" }),
    );
    await userEvent.click(
      await screen.findByRole("button", { name: "Discard" }),
    );
    expect(within(dialog).getByText("We own up.")).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Cancel" }),
    ).toBeInTheDocument();
  });

  it("draws a back arrow in the place of Close only on a step", async () => {
    openValues(picked);
    const dialog = await openValue("Accountability");
    const back = { name: "Back to Accountability" };
    expect(within(dialog).queryByRole("button", back)).toBeNull();
    await userEvent.click(
      within(dialog).getByRole("button", { name: MEANING_ROW }),
    );
    expect(within(dialog).queryByRole("button", { name: "Close" })).toBeNull();
    await userEvent.click(within(dialog).getByRole("button", back));
    expect(
      within(dialog).getByRole("button", { name: MEANING_ROW }),
    ).toHaveFocus();
    expect(
      within(dialog).getByRole("button", { name: "Close" }),
    ).toBeInTheDocument();
  });

  it("goes back to the list on browser Back from an unchanged step", async () => {
    openValues(picked);
    const dialog = await openValue("Accountability");
    await userEvent.click(
      within(dialog).getByRole("button", { name: MEANING_ROW }),
    );
    fireEvent.popState(window);
    expect(
      await within(dialog).findByRole("button", { name: SIGNALS_ROW }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
  });

  it("says whether each part is written, with no step number", async () => {
    openValues(picked);
    const dialog = await openValue("Accountability");
    expect(
      within(dialog).getByRole("button", { name: MEANING_ROW }),
    ).toHaveAccessibleDescription("Finished We own up.");
    expect(
      within(dialog).getByRole("button", { name: SIGNALS_ROW }),
    ).toHaveAccessibleDescription(/^Not written yet /);
    expect(within(dialog).queryByText(/^Step \d/)).not.toBeInTheDocument();
  });
});
