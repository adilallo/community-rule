import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import DeleteAccount from "../../app/components/modals/DeleteAccount";
import { FinalReviewCommunityContextEditModal } from "../../app/(app)/create/components/FinalReviewCommunityContextEditModal";
import { FinalReviewTitleEditModal } from "../../app/(app)/create/components/FinalReviewTitleEditModal";
import {
  MethodCardPolicyDialog,
  type MethodCardPolicyStep,
} from "../../app/(app)/create/components/MethodCardPolicyDialog";
import { renderWithProviders, screen, within } from "../utils/test-utils";

const DISCARD_TITLE = "Discard unsaved changes?";

/** Every button below the dialog's body, in the order Tab meets them. */
function bottomButtons(dialog: HTMLElement): HTMLButtonElement[] {
  const footer = dialog.querySelector<HTMLElement>(
    '[data-figma-node="22078:587758"]',
  );
  expect(footer, "the dialog uses the shared button row").not.toBeNull();
  return within(footer!).queryAllByRole<HTMLButtonElement>("button");
}
const labels = (dialog: HTMLElement) =>
  bottomButtons(dialog).map(
    (button) => button.getAttribute("aria-label") ?? shownText(button),
  );

/** The label a person sees: the hidden twin that keeps the width is left out. */
function shownText(button: HTMLElement): string {
  const copy = button.cloneNode(true) as HTMLElement;
  copy
    .querySelectorAll('[aria-hidden="true"]')
    .forEach((node) => node.remove());
  return copy.textContent?.trim() ?? "";
}

function liveWords(root: HTMLElement): string {
  return [...root.querySelectorAll('[role="status"], [aria-live="polite"]')]
    .map((node) => node.textContent ?? "")
    .join(" ");
}

const editors = [
  {
    name: "Community name",
    before: "Fern Street Garden",
    Modal: FinalReviewTitleEditModal,
  },
  {
    name: "Community description",
    before: "We grow food together.",
    Modal: FinalReviewCommunityContextEditModal,
  },
];

describe.each(editors)(
  "$name: one button that is never off",
  ({ name, before, Modal }) => {
    function open() {
      const onClose = vi.fn();
      const onSave = vi.fn();
      renderWithProviders(
        <Modal
          isOpen
          onClose={onClose}
          onSave={onSave}
          initialValue={before}
        />,
      );
      const dialog = screen.getByRole("dialog", { name });
      return {
        dialog,
        field: within(dialog).getByRole("textbox"),
        onClose,
        onSave,
      };
    }

    it("shows only Cancel, switched on, before anything has changed", () => {
      const { dialog } = open();
      expect(labels(dialog)).toEqual(["Cancel"]);
      expect(bottomButtons(dialog)[0]).toBeEnabled();
    });

    it("closes at once when nothing has changed", async () => {
      const { dialog, onClose } = open();
      await userEvent.click(bottomButtons(dialog)[0]);
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(screen.queryByText(DISCARD_TITLE)).not.toBeInTheDocument();
    });

    it("turns the same button into Save, and back when the edit is undone", async () => {
      const { dialog, field } = open();
      const button = bottomButtons(dialog)[0];
      await userEvent.type(field, "s");
      expect(labels(dialog)).toEqual(["Save"]);
      expect(bottomButtons(dialog)[0]).toBe(button);
      expect(field).toHaveFocus();
      await userEvent.type(field, "{Backspace}");
      expect(labels(dialog)).toEqual(["Cancel"]);
      expect(bottomButtons(dialog)[0]).toBe(button);
      expect(field).toHaveFocus();
    });

    it("says once that the changes can be saved", async () => {
      const { dialog, field } = open();
      expect(liveWords(dialog)).not.toMatch(/save/i);
      await userEvent.type(field, "s");
      const said = liveWords(dialog);
      expect(said).toMatch(/save/i);
      await userEvent.type(field, "s");
      expect(liveWords(dialog)).toBe(said);
    });

    const waysOut: [string, (_dialog: HTMLElement) => Promise<unknown>][] = [
      [
        "the close button",
        (dialog) =>
          userEvent.click(
            within(dialog).getByRole("button", { name: /close/i }),
          ),
      ],
      ["Escape", () => userEvent.keyboard("{Escape}")],
      ["a click outside", (dialog) => userEvent.click(dialog.parentElement!)],
    ];

    it.each(waysOut)(
      "asks before %s drops typed words",
      async (_way, leave) => {
        const { dialog, field, onClose } = open();
        await userEvent.type(field, "s");
        await leave(dialog);
        const ask = await screen.findByRole("dialog", { name: DISCARD_TITLE });
        expect(onClose).not.toHaveBeenCalled();
        expect(ask).toHaveTextContent("Your changes will be lost.");
        await userEvent.click(
          within(ask).getByRole("button", { name: "Keep editing" }),
        );
        expect(onClose).not.toHaveBeenCalled();
        expect(field).toHaveValue(`${before}s`);
        await leave(dialog);
        await userEvent.click(
          within(
            await screen.findByRole("dialog", { name: DISCARD_TITLE }),
          ).getByRole("button", { name: "Discard" }),
        );
        expect(onClose).toHaveBeenCalledTimes(1);
      },
    );

    it("Escape in the question goes back to the words, not to a second question", async () => {
      const { field, onClose } = open();
      await userEvent.type(field, "s");
      await userEvent.keyboard("{Escape}");
      await screen.findByRole("dialog", { name: DISCARD_TITLE });
      await userEvent.keyboard("{Escape}");
      expect(screen.queryByText(DISCARD_TITLE)).not.toBeInTheDocument();
      expect(onClose).not.toHaveBeenCalled();
      expect(field).toHaveFocus();
    });
  },
);

describe("Community name with no words left", () => {
  it("keeps Save on and says under the field what is missing", async () => {
    const onSave = vi.fn();
    renderWithProviders(
      <FinalReviewTitleEditModal
        isOpen
        onClose={vi.fn()}
        onSave={onSave}
        initialValue="Fern Street Garden"
      />,
    );
    const dialog = screen.getByRole("dialog");
    const field = within(dialog).getByRole("textbox");
    await userEvent.clear(field);
    expect(labels(dialog)).toEqual(["Save"]);
    expect(bottomButtons(dialog)[0]).toBeEnabled();
    await userEvent.click(bottomButtons(dialog)[0]);
    expect(onSave).not.toHaveBeenCalled();
    expect(field).toBeInvalid();
    expect(field).toHaveAccessibleDescription();
  });
});

describe("A library card", () => {
  const steps: MethodCardPolicyStep[] = [
    {
      id: "core",
      title: "Who holds the keys",
      emptyDescription: "Write this part of the card.",
      done: false,
      summary: "",
      renderEditor: () => <textarea aria-label="Who holds the keys" />,
    },
  ];
  const base = {
    isOpen: true,
    cardLabel: "Accounts and keys",
    steps,
    onClose: vi.fn(),
    onConfirm: vi.fn(),
  };

  it("shows only Add to Rule when it is not in the Rule", () => {
    renderWithProviders(<MethodCardPolicyDialog {...base} editing={false} />);
    const dialog = screen.getByRole("dialog");
    expect(labels(dialog)).toEqual(["Add to Rule"]);
    expect(bottomButtons(dialog)[0]).toBeEnabled();
  });

  it("shows Deselect, then Cancel or Save, when it is in the Rule", () => {
    const { rerender } = renderWithProviders(
      <MethodCardPolicyDialog
        {...base}
        editing
        changed={false}
        onDeselect={vi.fn()}
      />,
    );
    const dialog = screen.getByRole("dialog");
    expect(labels(dialog)).toEqual(["Deselect", "Cancel"]);
    const right = bottomButtons(dialog)[1];
    right.focus();
    rerender(
      <MethodCardPolicyDialog {...base} editing changed onDeselect={vi.fn()} />,
    );
    expect(labels(dialog)).toEqual(["Deselect", "Save"]);
    expect(right).toHaveFocus();
    bottomButtons(dialog).forEach((button) => expect(button).toBeEnabled());
  });
});

describe("Tab in Delete account", () => {
  afterEach(() => vi.restoreAllMocks());

  it("stays in the dialog while Delete account is off", async () => {
    renderWithProviders(
      <>
        <a href="#behind">Behind</a>
        <DeleteAccount
          isOpen
          onClose={vi.fn()}
          onConfirm={vi.fn()}
          rules={[]}
          listStatus="ready"
          onRetryList={vi.fn()}
          onExportPdf={vi.fn()}
          onExportMarkdown={vi.fn()}
        />
        <a href="#after">After</a>
      </>,
    );
    const dialog = screen.getByRole("dialog");
    expect(labels(dialog)).toEqual(["Cancel", "Delete account"]);
    bottomButtons(dialog)[0].focus();
    await userEvent.tab();
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
  });
});
