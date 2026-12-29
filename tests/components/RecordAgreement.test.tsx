import { useState } from "react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import RecordAgreement from "../../app/components/modals/RecordAgreement";
import {
  renderWithProviders,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";

const TITLE = "When and how you agreed";
const DATE = "Date your community agreed";
const HOW = "How your community agreed";
const QUESTION = "Discard unsaved changes?";

type Props = {
  date?: string;
  how?: string;
  saveBusy?: boolean;
  saveFailed?: boolean;
  onSave?: () => void;
};

/** Holds the fields as the finished Rule's page does, with a way to reopen. */
function Host({
  date = "",
  how = "",
  saveBusy = false,
  saveFailed = false,
  onSave = vi.fn(),
}: Props) {
  const [open, setOpen] = useState(true);
  const [dateValue, setDateValue] = useState(date);
  const [howValue, setHowValue] = useState(how);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setDateValue(date);
          setHowValue(how);
          setOpen(true);
        }}
      >
        Open again
      </button>
      <RecordAgreement
        isOpen={open}
        onClose={() => setOpen(false)}
        dateValue={dateValue}
        howValue={howValue}
        onDateChange={setDateValue}
        onHowChange={setHowValue}
        onSave={onSave}
        saveBusy={saveBusy}
        saveFailed={saveFailed}
        nothingToSave={false}
      />
    </>
  );
}

const record = () => screen.getByRole("dialog", { name: TITLE });
const field = (label: string) => within(record()).getByLabelText(label);
const question = () => screen.queryByRole("dialog", { name: QUESTION });
const isClosed = () => screen.queryByRole("dialog") === null;

const exits: [string, () => Promise<unknown>][] = [
  ["Escape", () => userEvent.keyboard("{Escape}")],
  [
    "the close button",
    () =>
      userEvent.click(within(record()).getByRole("button", { name: /close/i })),
  ],
  [
    "a press outside",
    () => userEvent.click(record().closest(".fixed") as HTMLElement),
  ],
  [
    "Cancel",
    () =>
      userEvent.click(within(record()).getByRole("button", { name: "Cancel" })),
  ],
];

describe("Record your agreement asks before typed words go", () => {
  describe.each(exits)("%s", (_name, leave) => {
    it("closes at once when nothing was typed", async () => {
      renderWithProviders(<Host date="25 April 2027" how="By vote" />);
      await leave();
      expect(isClosed()).toBe(true);
    });

    it("asks after an edit, and Keep editing keeps both fields", async () => {
      renderWithProviders(<Host date="25 April 2027" />);
      await userEvent.type(field(DATE), ", at noon");
      await userEvent.type(field(HOW), "Everyone said yes");
      await leave();
      expect(question()).toBeInTheDocument();
      await userEvent.click(
        screen.getByRole("button", { name: "Keep editing" }),
      );
      expect(question()).toBeNull();
      expect(field(DATE)).toHaveValue("25 April 2027, at noon");
      expect(field(HOW)).toHaveValue("Everyone said yes");
    });

    it("closes on Discard", async () => {
      renderWithProviders(<Host />);
      await userEvent.type(field(HOW), "By vote");
      await leave();
      await userEvent.click(screen.getByRole("button", { name: "Discard" }));
      expect(isClosed()).toBe(true);
    });

    it("closes at once when the edit was undone", async () => {
      renderWithProviders(<Host how="By vote" />);
      await userEvent.type(field(HOW), "s");
      await userEvent.type(field(HOW), "{Backspace}");
      await leave();
      expect(isClosed()).toBe(true);
    });

    it("does nothing while the save runs", async () => {
      const view = renderWithProviders(<Host />);
      await userEvent.type(field(HOW), "By vote");
      view.rerender(<Host saveBusy />);
      await leave();
      expect(question()).toBeNull();
      expect(field(HOW)).toHaveValue("By vote");
    });

    it("still asks after a save that failed", async () => {
      const view = renderWithProviders(<Host />);
      await userEvent.type(field(HOW), "By vote");
      view.rerender(<Host saveBusy />);
      view.rerender(<Host saveFailed />);
      await leave();
      expect(question()).toBeInTheDocument();
    });
  });

  it("says Saving while the save runs, with focus still on the button", async () => {
    const view = renderWithProviders(<Host how="By vote" />);
    const save = within(record()).getByRole("button", { name: "Save" });
    save.focus();
    view.rerender(<Host how="By vote" saveBusy />);
    await waitFor(() => expect(save).toHaveAccessibleName("Saving"));
    expect(save).toHaveFocus();
  });

  it("compares with what the fields held at the latest opening", async () => {
    renderWithProviders(<Host how="By vote" />);
    await userEvent.type(field(HOW), "s");
    await userEvent.keyboard("{Escape}");
    await userEvent.click(screen.getByRole("button", { name: "Discard" }));
    await userEvent.click(screen.getByRole("button", { name: "Open again" }));
    expect(field(HOW)).toHaveValue("By vote");
    await userEvent.keyboard("{Escape}");
    expect(isClosed()).toBe(true);
  });

  it("saves with both fields empty, also after clearing them", async () => {
    const onSave = vi.fn();
    renderWithProviders(<Host how="By vote" onSave={onSave} />);
    await userEvent.clear(field(HOW));
    const save = within(record()).getByRole("button", { name: "Save" });
    expect(save).toBeEnabled();
    await userEvent.click(save);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(question()).toBeNull();
  });

  it("keeps how you agreed on one line of text", async () => {
    renderWithProviders(<Host />);
    await userEvent.click(field(HOW));
    await userEvent.paste("Lazy consensus.\nNobody raised a concern.");
    expect(field(HOW)).toHaveValue("Lazy consensus. Nobody raised a concern.");
  });

  it("sends Escape and Tab to the question only while it is open", async () => {
    renderWithProviders(<Host />);
    await userEvent.type(field(HOW), "By vote");
    await userEvent.keyboard("{Escape}");
    for (let i = 0; i < 6; i++) {
      await userEvent.tab();
      expect(question()).toContainElement(
        document.activeElement as HTMLElement,
      );
    }
    await userEvent.keyboard("{Escape}");
    expect(question()).toBeNull();
    expect(field(HOW)).toHaveValue("By vote");
  });
});
