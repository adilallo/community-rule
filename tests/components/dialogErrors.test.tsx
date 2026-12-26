import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import AskOrganizerInquiryModal from "../../app/components/modals/AskOrganizerInquiry";
import DeleteAccount from "../../app/components/modals/DeleteAccount";
import RecordAgreement from "../../app/components/modals/RecordAgreement";
import { PendingGuestClaimsPrompt } from "../../app/(app)/_components/PendingGuestClaimsPrompt";
import { renderWithProviders, screen, within } from "../utils/test-utils";

const ALERT = '[data-figma-node="6351:14646"]';

/** Plain red words inside the dialog, heard once and tied to the control. */
function expectPlainRedWords(
  dialog: HTMLElement,
  control: HTMLElement,
  words: string | RegExp,
  size = "text-x-small-paragraph",
) {
  expect(document.querySelector(ALERT)).toBeNull();
  const line = within(dialog).getByText(words);
  expect(line.className).toContain(size);
  expect(line.className).toContain("--color-content-default-negative-primary");
  expect(control).toHaveAccessibleDescription(
    expect.stringMatching(words instanceof RegExp ? words : new RegExp(words)),
  );
  const heard = [
    ...document.querySelectorAll(
      '[role="alert"], [role="status"], [aria-live]',
    ),
  ].filter((node) => node.contains(line));
  expect(heard).toHaveLength(1);
}

afterEach(() => vi.unstubAllGlobals());

describe("Red words instead of an alert", () => {
  it("Ask an organizer: above Send question", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    renderWithProviders(<AskOrganizerInquiryModal isOpen onClose={vi.fn()} />);
    const dialog = screen.getByRole("dialog");
    await userEvent.type(
      within(dialog).getByLabelText("Email address"),
      "rosa@example.org",
    );
    await userEvent.type(
      within(dialog).getByLabelText("Your question"),
      "How do we decide who holds the keys?",
    );
    const send = within(dialog).getByRole("button", { name: "Send question" });
    await userEvent.click(send);
    await within(dialog).findByText(/We could not send that\./);
    expectPlainRedWords(
      dialog,
      send,
      /We could not send that\. Try again in a moment\./,
    );
    expect(within(dialog).getByLabelText("Your question")).toHaveValue(
      "How do we decide who holds the keys?",
    );
  });

  it("Record your agreement: beside Save", () => {
    renderWithProviders(
      <RecordAgreement
        isOpen
        onClose={vi.fn()}
        dateValue="25 April 2027"
        howValue=""
        onDateChange={vi.fn()}
        onHowChange={vi.fn()}
        onSave={vi.fn()}
        saveBusy={false}
        nothingToSave={false}
        saveFailed
      />,
    );
    const dialog = screen.getByRole("dialog");
    expectPlainRedWords(
      dialog,
      within(dialog).getByRole("button", { name: "Save" }),
      /Check your connection and try again\./,
      "text-small-paragraph",
    );
  });

  it("Delete account: beside Delete account", async () => {
    const words = "Your account was not deleted. Try again in a moment.";
    renderWithProviders(
      <DeleteAccount
        isOpen
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        rules={[]}
        listStatus="ready"
        onRetryList={vi.fn()}
        onExportPdf={vi.fn()}
        onExportMarkdown={vi.fn()}
        error={words}
      />,
    );
    const dialog = screen.getByRole("dialog");
    await userEvent.click(within(dialog).getByRole("checkbox"));
    expectPlainRedWords(
      dialog,
      within(dialog).getByRole("button", { name: "Delete account" }),
      words,
      "text-small-paragraph",
    );
  });

  it("Keep a Rule after login: in the dialog, not in a toast behind it", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    renderWithProviders(
      <PendingGuestClaimsPrompt
        rules={[{ id: "r1", title: "Fern Street Garden" }]}
        onResolved={vi.fn()}
      />,
    );
    const dialog = screen.getByRole("dialog");
    const add = within(dialog).getByRole("button", {
      name: "Add to my account",
    });
    await userEvent.click(add);
    await within(dialog).findByText(/try again/i);
    expectPlainRedWords(dialog, add, /try again/i);
  });

  it("the shared error line is there, empty, before anything fails", () => {
    renderWithProviders(<AskOrganizerInquiryModal isOpen onClose={vi.fn()} />);
    const dialog = screen.getByRole("dialog");
    expect(dialog.querySelectorAll('[role="alert"]')).toHaveLength(1);
    dialog
      .querySelectorAll('[role="alert"], [aria-live]')
      .forEach((region) => expect(region).toBeEmptyDOMElement());
  });
});
