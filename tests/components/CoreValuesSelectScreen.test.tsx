import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, fireEvent, waitFor, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders, dispatchBeforeUnload } from "../utils/test-utils";
import { CoreValuesSelectScreen } from "../../app/(app)/create/screens/select/CoreValuesSelectScreen";
import partHelp from "../../messages/en/create/customRule/partHelp.json";

const MEANING_STEP = "What does this value mean to your community?";
const SIGNALS_STEP = "Signals of violation";
const DRAFTED_HINT = "A first draft. Change anything that does not fit.";
const OWN_WORDS_HINT =
  "These are your community’s words. Change anything that does not fit.";
const ADD_TO_RULE = "Add to Rule";
const CUSTOMIZE_NAME = "What do you call this value?";
const CUSTOMIZE_DESCRIPTION = "How do you want to describe this value?";
const SECTIONS_STEP = "Your value’s sections";

describe("CoreValuesSelectScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  const KEEP_QUESTION = "Keep your changes to this value?";

  /** Changes the meaning of Accessibility and closes it. */
  async function leaveChangedValue() {
    await openValueDialog();
    await editMeaningInOpenDialog("Changed meaning");
    fireEvent.keyDown(document, { key: "Escape" });
    return screen.findByRole("dialog", { name: KEEP_QUESTION });
  }

  async function answer(question: HTMLElement, name: "Keep" | "Discard") {
    fireEvent.click(within(question).getByRole("button", { name }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  }

  async function openValueDialog(label = "Accessibility") {
    fireEvent.click(screen.getByRole("button", { name: label }));
    return screen.findByRole("dialog");
  }

  async function editMeaningInOpenDialog(next: string) {
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: MEANING_STEP }));
    fireEvent.change(within(dialog).getByRole("textbox"), {
      target: { value: next },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
  }

  async function confirmPendingValue(dialog: HTMLElement) {
    fireEvent.click(within(dialog).getByRole("button", { name: ADD_TO_RULE }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  }

  it("closes the value dialog on browser Back and stays on values", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    await openValueDialog();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    window.dispatchEvent(new PopStateEvent("popstate"));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(
      screen.getByRole("heading", { name: "Choose up to six core values" }),
    ).toBeInTheDocument();
  });

  it("does not close the value dialog while typing meaning", async () => {
    const back = vi.spyOn(window.history, "back");
    renderWithProviders(<CoreValuesSelectScreen />);
    await openValueDialog();
    back.mockClear();
    await editMeaningInOpenDialog("typed meaning");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(back).not.toHaveBeenCalled();
    expect(
      screen.getByRole("heading", { name: "Choose up to six core values" }),
    ).toBeInTheDocument();
  });

  it("opens a card of meaning and signals rows when a preset chip is clicked", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    const dialog = await openValueDialog();
    expect(within(dialog).getByText("Accessibility")).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: MEANING_STEP }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: SIGNALS_STEP }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        "How do we know when we are not living up to this value?",
      ),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: ADD_TO_RULE }),
    ).toBeInTheDocument();
    expect(
      within(dialog).queryByRole("button", { name: "Cancel" }),
    ).not.toBeInTheDocument();
    expect(
      within(dialog).queryByRole("button", { name: "Deselect" }),
    ).not.toBeInTheDocument();
    expect(
      within(dialog).queryByRole("button", { name: "Remove" }),
    ).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Value options" }));
    expect(
      screen.getByRole("menuitem", { name: "Customize" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: "Make a copy" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("menuitem", { name: "Remove" }),
    ).not.toBeInTheDocument();
  });

  it("places Shared leadership between Self-governance and Simplicity", () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    const chips = screen
      .getAllByRole("button")
      .map((el) => el.textContent ?? "");
    const selfGov = chips.indexOf("Self-governance");
    const shared = chips.indexOf("Shared leadership");
    const simplicity = chips.indexOf("Simplicity");
    expect(selfGov).toBeGreaterThanOrEqual(0);
    expect(shared).toBe(selfGov + 1);
    expect(simplicity).toBe(shared + 1);
  });

  it("starts a meaning step empty and Generate draft inserts catalog copy", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    const dialog = await openValueDialog();
    expect(within(dialog).queryByRole("textbox")).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: MEANING_STEP }));
    const field = within(dialog).getByRole("textbox") as HTMLTextAreaElement;
    expect(field.value).toBe("");
    expect(field).toHaveAttribute("placeholder", "Write a sentence or two.");
    expect(
      within(dialog).getByText("See our first draft for this value"),
    ).toBeInTheDocument();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Generate draft" }),
    );
    expect(field.value).toMatch(/usable by everyone/i);
    expect(
      within(dialog).queryByRole("button", { name: "Generate draft" }),
    ).not.toBeInTheDocument();
    expect(field).toHaveAccessibleDescription(DRAFTED_HINT);
    expect(within(dialog).queryByText(OWN_WORDS_HINT)).not.toBeInTheDocument();

    fireEvent.change(field, { target: { value: `${field.value} On Sundays.` } });
    expect(field).toHaveAccessibleDescription(OWN_WORDS_HINT);
    expect(within(dialog).queryByText(DRAFTED_HINT)).not.toBeInTheDocument();
  });

  it("still calls an untouched draft ours when its section opens again", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    const dialog = await openValueDialog();
    const openSignals = () =>
      fireEvent.click(
        within(dialog).getByRole("button", { name: SIGNALS_STEP }),
      );
    openSignals();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Generate draft" }),
    );
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    openSignals();
    expect(within(dialog).getByRole("textbox")).toHaveAccessibleDescription(
      DRAFTED_HINT,
    );
  });

  it.each([
    [MEANING_STEP, partHelp.coreValues.meaning],
    [SIGNALS_STEP, partHelp.coreValues.signals],
  ])("has a help tip once %s is open, and none in the list", async (step, tip) => {
    renderWithProviders(<CoreValuesSelectScreen />);
    const dialog = await openValueDialog();
    expect(
      within(dialog).queryByRole("button", { name: /^About / }),
    ).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: step }));

    const icon = within(dialog).getByRole("button", { name: `About ${step}` });
    expect(icon).toHaveAccessibleDescription(tip);
    fireEvent.click(icon);
    expect(within(dialog).getByRole("tooltip")).toHaveTextContent(tip);
    fireEvent.keyDown(icon, { key: "Escape" });
    expect(within(dialog).queryByRole("tooltip")).not.toBeInTheDocument();
    expect(within(dialog).getByRole("textbox")).toBeInTheDocument();
  });

  it("asks for signals in the same words before and after a meaning is written", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    const dialog = await openValueDialog();
    const row = () => within(dialog).getByRole("button", { name: SIGNALS_STEP });
    const question = "How do we know when we are not living up to this value?";
    expect(row()).toHaveTextContent(question);
    await editMeaningInOpenDialog("typed meaning");
    expect(within(dialog).getByText("typed meaning")).toBeInTheDocument();
    expect(row()).toHaveTextContent(question);
  });

  it.each([MEANING_STEP, SIGNALS_STEP])(
    "shows no count under the text of %s",
    async (step) => {
      renderWithProviders(<CoreValuesSelectScreen />);
      const dialog = await openValueDialog();
      fireEvent.click(within(dialog).getByRole("button", { name: step }));
      expect(within(dialog).getByRole("textbox")).toHaveAttribute(
        "maxlength",
        "8000",
      );
      expect(within(dialog).queryByText(/\/8000/)).not.toBeInTheDocument();
    },
  );

  it("opens a signals step with Generate draft on an empty field", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    const dialog = await openValueDialog();
    fireEvent.click(within(dialog).getByRole("button", { name: SIGNALS_STEP }));
    expect(within(dialog).getByRole("textbox")).toHaveValue("");
    expect(
      within(dialog).getByRole("button", { name: "Generate draft" }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        "How do we know when we are not living up to Accessibility?",
      ),
    ).toBeInTheDocument();
  });

  it("returns from a step to the card when Cancel is clicked", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    const dialog = await openValueDialog();
    fireEvent.click(within(dialog).getByRole("button", { name: MEANING_STEP }));
    expect(within(dialog).getByRole("textbox")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(within(dialog).queryByRole("textbox")).not.toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: MEANING_STEP }),
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: ADD_TO_RULE }),
    ).toBeInTheDocument();
  });

  it("closes a pending value without confirm when fields are unchanged", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    await openValueDialog();
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(
      screen.getByRole("button", { name: "Accessibility", pressed: false }),
    ).toBeInTheDocument();
  });

  it("asks whether to keep a changed value, and forgets the words on Discard", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    const question = await leaveChangedValue();
    expect(question).toHaveTextContent(
      "What you wrote stays in this value. It does not go in your Rule until you add or save the value.",
    );
    await answer(question, "Discard");
    expect(await openValueDialog()).not.toHaveTextContent("Changed meaning");
  });

  it("does not block tab close when a pending value is unchanged", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    await openValueDialog();
    expect(dispatchBeforeUnload()).toBe(false);
  });

  it("blocks tab close after editing a pending value", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    fireEvent.click(screen.getByText("Accessibility"));
    await editMeaningInOpenDialog("Changed meaning");
    expect(dispatchBeforeUnload()).toBe(true);
  });

  it("keeps the words of a changed value on Keep, out of the Rule", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    await answer(await leaveChangedValue(), "Keep");
    expect(screen.getByText("0 of 6 picked")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Accessibility", pressed: false }),
    ).toBeInTheDocument();

    const dialog = await openValueDialog();
    expect(within(dialog).getByText("Changed meaning")).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: ADD_TO_RULE }),
    ).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("keeps a value with empty meaning and signals when Add to Rule is clicked", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    const dialog = await openValueDialog();
    await confirmPendingValue(dialog);
    expect(
      screen.getByRole("button", { name: "Accessibility", pressed: true }),
    ).toBeInTheDocument();
    expect(screen.getByText("1 of 6 picked")).toBeInTheDocument();
  });

  it("opens meaning and signals steps editable without Customize", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    const dialog = await openValueDialog();
    fireEvent.click(within(dialog).getByRole("button", { name: MEANING_STEP }));
    expect(within(dialog).getByRole("textbox")).toBeEnabled();
    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    fireEvent.click(within(dialog).getByRole("button", { name: SIGNALS_STEP }));
    expect(within(dialog).getByRole("textbox")).toBeEnabled();
  });

  it("shows Deselect after the value has been added, not Remove in the kebab", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    const pending = await openValueDialog();
    await confirmPendingValue(pending);
    fireEvent.click(screen.getByText("Accessibility"));
    const editing = await screen.findByRole("dialog");
    expect(
      within(editing).getByRole("button", { name: "Deselect" }),
    ).toBeInTheDocument();
    expect(
      within(editing).getByRole("button", { name: "Cancel" }),
    ).toBeEnabled();
    expect(
      within(editing).queryByRole("button", { name: "Save" }),
    ).not.toBeInTheDocument();
    expect(
      within(editing).queryByRole("button", { name: "Remove" }),
    ).not.toBeInTheDocument();
    fireEvent.click(
      within(editing).getByRole("button", { name: "Value options" }),
    );
    expect(
      screen.queryByRole("menuitem", { name: "Remove" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: "Customize" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: "Make a copy" }),
    ).toBeInTheDocument();
  });

  it("Deselect takes a confirmed value out of the selection", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    const pending = await openValueDialog();
    await confirmPendingValue(pending);
    fireEvent.click(screen.getByText("Accessibility"));
    const editing = await screen.findByRole("dialog");
    fireEvent.click(within(editing).getByRole("button", { name: "Deselect" }));
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(
      screen.getByRole("button", { name: "Accessibility", pressed: false }),
    ).toBeInTheDocument();
    expect(screen.getByText("0 of 6 picked")).toBeInTheDocument();
  });

  it("Customize walks name and description before policy details", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    const dialog = await openValueDialog();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Value options" }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Customize" }));

    expect(
      await screen.findByRole("textbox", { name: CUSTOMIZE_NAME }),
    ).toHaveValue("Accessibility");
    expect(screen.queryByText(SECTIONS_STEP)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("textbox", { name: CUSTOMIZE_DESCRIPTION })).toHaveValue("");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(
      await screen.findByText(SECTIONS_STEP),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", {
        name: MEANING_STEP,
      }),
    ).toBeInTheDocument();
  });

  it("Customize shows meaning saved from the value modal", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    fireEvent.click(screen.getByText("Accessibility"));
    await editMeaningInOpenDialog("Edited meaning from value modal");
    const pending = screen.getByRole("dialog");
    await confirmPendingValue(pending);
    fireEvent.click(screen.getByText("Accessibility"));
    const editing = await screen.findByRole("dialog");
    fireEvent.click(
      within(editing).getByRole("button", { name: "Value options" }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Customize" }));
    expect(await screen.findByRole("textbox", { name: CUSTOMIZE_NAME })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByRole("textbox", { name: CUSTOMIZE_DESCRIPTION })).toHaveValue("");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    fireEvent.click(
      await screen.findByRole("button", {
        name: MEANING_STEP,
      }),
    );
    expect(
      screen.getByDisplayValue("Edited meaning from value modal"),
    ).toBeInTheDocument();
  });

  it("closing Customize without Finalize returns to the value modal", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    const dialog = await openValueDialog();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Value options" }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Customize" }));
    expect(
      await screen.findByRole("textbox", { name: CUSTOMIZE_NAME }),
    ).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(
        screen.queryByRole("textbox", { name: CUSTOMIZE_NAME }),
      ).not.toBeInTheDocument();
    });
    const valueDialog = screen.getByRole("dialog");
    expect(
      within(valueDialog).getByRole("button", { name: ADD_TO_RULE }),
    ).toBeInTheDocument();
  });

  it.each([
    ["Keep", "Open doors"],
    ["Discard", "Accessibility"],
  ] as const)(
    "%s on a changed Customize goes back to the value as %s",
    async (choice, label) => {
      renderWithProviders(<CoreValuesSelectScreen />);
      const dialog = await openValueDialog();
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Value options" }),
      );
      fireEvent.click(screen.getByRole("menuitem", { name: "Customize" }));
      fireEvent.change(
        await screen.findByRole("textbox", { name: CUSTOMIZE_NAME }),
        { target: { value: "Open doors" } },
      );
      fireEvent.keyDown(document, { key: "Escape" });
      fireEvent.click(
        within(
          await screen.findByRole("dialog", { name: KEEP_QUESTION }),
        ).getByRole("button", { name: choice }),
      );
      expect(
        await screen.findByRole("heading", { name: label }),
      ).toBeInTheDocument();
      expect(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: ADD_TO_RULE,
        }),
      ).toBeInTheDocument();
    },
  );

  it("Customize Finalize shows reordered fields in the value modal", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    const dialog = await openValueDialog();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Value options" }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Customize" }));

    fireEvent.click(await screen.findByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(
      await screen.findByText(SECTIONS_STEP),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: MEANING_STEP }));
    fireEvent.click(screen.getByRole("button", { name: /^Move .* down$/ }));
    fireEvent.click(screen.getByRole("button", { name: "Done" }));

    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(
        screen.queryByRole("textbox", { name: CUSTOMIZE_NAME }),
      ).not.toBeInTheDocument();
    });

    const result = screen.getByRole("dialog");
    const labels = within(result)
      .getAllByRole("textbox")
      .map((el) =>
        ((el as HTMLTextAreaElement).labels[0]?.textContent ?? "").trim(),
      );
    expect(labels[0]).toMatch(/Signals of violation/i);
    expect(labels[1]).toMatch(/What does this value mean to your community/);
  });

  it("collapses the field-type picker after adding a custom field", async () => {
    renderWithProviders(<CoreValuesSelectScreen />);
    const dialog = await openValueDialog();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Value options" }),
    );
    fireEvent.click(screen.getByRole("menuitem", { name: "Customize" }));
    fireEvent.click(await screen.findByRole("button", { name: "Next" }));
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await screen.findByText(SECTIONS_STEP);

    const wizard = screen.getByRole("dialog");
    fireEvent.click(
      within(wizard).getByRole("button", { name: "Add your own section" }),
    );
    fireEvent.click(within(wizard).getByRole("button", { name: "Text" }));
    fireEvent.change(
      await screen.findByRole("textbox", { name: "Name this section" }),
      { target: { value: "Section name" } },
    );
    fireEvent.click(screen.getByRole("button", { name: "Done" }));

    expect(
      await within(wizard).findByRole("button", {
        name: "Add your own section",
      }),
    ).toBeInTheDocument();
    expect(
      within(wizard).queryByRole("button", { name: "Text" }),
    ).not.toBeInTheDocument();
    expect(
      within(wizard).getByRole("button", { name: "Section name" }),
    ).toBeInTheDocument();
  });
});
