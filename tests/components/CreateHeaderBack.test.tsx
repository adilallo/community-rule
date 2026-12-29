import React, { useState } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { renderWithProviders } from "../utils/test-utils";
import Create from "../../app/components/modals/Create";

const onClose = vi.fn();
const onBack = vi.fn();

const PARTS = ["Scope", "Norms"];

function ListAndParts({
  autoFocus = false,
  ids = true,
  children,
}: {
  autoFocus?: boolean;
  ids?: boolean;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Create
      isOpen
      onClose={onClose}
      title={open ?? "Signal"}
      showBackButton={false}
      onHeaderBack={
        open
          ? () => {
              onBack();
              setOpen(null);
            }
          : undefined
      }
      backAriaLabel="Back to Signal"
      kebabMenuItems={[{ id: "copy", label: "Copy", leadingIcon: "edit" }]}
    >
      {open ? (
        <>
          <textarea aria-label="Words" autoFocus={autoFocus} />
          {children}
        </>
      ) : (
        PARTS.map((part) => (
          <button
            key={part}
            id={ids ? `row-${part}` : undefined}
            type="button"
            onClick={() => setOpen(part)}
          >
            {part}
          </button>
        ))
      )}
    </Create>
  );
}

const openPart = async (name = "Norms") => {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name }));
  return user;
};

describe("Create with a back arrow", () => {
  beforeEach(() => vi.clearAllMocks());

  it("draws the arrow in the place of Close, only while a part is open", async () => {
    renderWithProviders(<ListAndParts />);
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Back/ })).toBeNull();

    await openPart();
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    expect(screen.getByRole("button", { name: "Back to Signal" })).toHaveClass(
      "size-6",
      "max-md:before:-inset-[10px]",
    );
  });

  it("is called Back without a name of its own", () => {
    renderWithProviders(
      <Create
        isOpen
        onClose={onClose}
        onHeaderBack={onBack}
        title="Norms"
        showBackButton={false}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it.each([
    [
      "the arrow",
      () =>
        fireEvent.click(screen.getByRole("button", { name: "Back to Signal" })),
    ],
    ["Escape", () => fireEvent.keyDown(document, { key: "Escape" })],
    [
      "a press outside",
      () => {
        const overlay = screen.getByRole("dialog").parentElement!;
        fireEvent.pointerDown(overlay);
        fireEvent.pointerUp(overlay);
        fireEvent.click(overlay);
      },
    ],
  ])("goes back with %s and does not close", async (_name, leave) => {
    renderWithProviders(<ListAndParts />);
    await openPart();
    leave();
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Norms" })).toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("lets an open menu and a field that uses Escape go first", async () => {
    renderWithProviders(
      <ListAndParts>
        <input
          aria-label="New choice"
          onKeyDown={(event) =>
            event.key === "Escape" && event.preventDefault()
          }
        />
      </ListAndParts>,
    );
    const user = await openPart();

    await user.click(screen.getByRole("button", { name: "More options" }));
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(onBack).not.toHaveBeenCalled();

    await user.click(screen.getByLabelText("New choice"));
    await user.keyboard("{Escape}");
    expect(onBack).not.toHaveBeenCalled();

    await user.click(screen.getByLabelText("Words"));
    await user.keyboard("{Escape}");
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("moves focus to the part's heading and back to its row, by keyboard", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ListAndParts />);
    screen.getByRole("button", { name: "Norms" }).focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("heading", { name: "Norms" })).toHaveFocus();

    await user.tab();
    expect(screen.getByLabelText("Words")).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Norms" })).toHaveFocus();
  });

  it("leaves focus in a field with autoFocus and still finds the row again", async () => {
    renderWithProviders(<ListAndParts autoFocus />);
    const user = await openPart();
    expect(screen.getByLabelText("Words")).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.getByRole("button", { name: "Norms" })).toHaveFocus();
  });

  it("keeps focus in the dialog when the row has no id", async () => {
    renderWithProviders(<ListAndParts ids={false} />);
    const user = await openPart();
    await user.keyboard("{Escape}");
    expect(screen.getByRole("heading", { name: "Signal" })).toHaveFocus();
  });
});
