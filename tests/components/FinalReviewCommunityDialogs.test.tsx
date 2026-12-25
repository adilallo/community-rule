import { describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import {
  renderWithProviders as render,
  screen,
  waitFor,
} from "../utils/test-utils";
import { FinalReviewTitleEditModal } from "../../app/(app)/create/components/FinalReviewTitleEditModal";
import { FinalReviewCommunityContextEditModal } from "../../app/(app)/create/components/FinalReviewCommunityContextEditModal";

function tabCloseIsBlocked(): boolean {
  const event = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(event);
  return event.defaultPrevented;
}

describe.each([
  ["Community name", FinalReviewTitleEditModal],
  ["Community description", FinalReviewCommunityContextEditModal],
])("%s dialog", (_name, Dialog) => {
  function open() {
    const onClose = vi.fn();
    const onSave = vi.fn();
    render(
      <Dialog
        isOpen
        initialValue="Garden coop"
        onClose={onClose}
        onSave={onSave}
      />,
    );
    return { onClose, onSave, field: screen.getByRole("textbox") };
  }

  it("closes at once when nothing changed", async () => {
    const { onClose } = open();
    expect(tabCloseIsBlocked()).toBe(false);
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("asks before changed words go, and keeps them on Keep editing", async () => {
    const { onClose, onSave, field } = open();
    await userEvent.type(field, " two");
    expect(tabCloseIsBlocked()).toBe(true);

    await userEvent.keyboard("{Escape}");
    await userEvent.click(
      await screen.findByRole("button", { name: "Keep editing" }),
    );
    expect(onClose).not.toHaveBeenCalled();
    expect(field).toHaveValue("Garden coop two");

    await userEvent.click(screen.getByRole("button", { name: "Close" }));
    await userEvent.click(
      await screen.findByRole("button", { name: "Discard" }),
    );
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(onSave).not.toHaveBeenCalled();
  });

  it("saves the changed words", async () => {
    const { onClose, onSave, field } = open();
    await userEvent.type(field, " two");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).toHaveBeenCalledWith("Garden coop two");
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("Enter in the Community name dialog", () => {
  function open() {
    const onClose = vi.fn();
    const onSave = vi.fn();
    render(
      <FinalReviewTitleEditModal
        isOpen
        initialValue="Garden coop"
        onClose={onClose}
        onSave={onSave}
      />,
    );
    return { onClose, onSave, field: screen.getByRole("textbox") };
  }

  it("saves a changed name", async () => {
    const { onSave, field } = open();
    await userEvent.type(field, " two{Enter}");
    expect(onSave).toHaveBeenCalledWith("Garden coop two");
  });

  it("does nothing while the name is unchanged", async () => {
    const { onClose, onSave, field } = open();
    await userEvent.type(field, "{Enter}");
    expect(onSave).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    expect(field).toBeValid();
  });

  it("stays open on an empty name and says what is missing", async () => {
    const { onSave, field } = open();
    await userEvent.clear(field);
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(onSave).not.toHaveBeenCalled();
    expect(field).toHaveFocus();
    expect(field).toHaveAccessibleDescription(
      "Add your community’s name to save it.",
    );
  });
});
