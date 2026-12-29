import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CustomMethodCardWizard, {
  type CustomMethodCardWizardProps,
} from "../../app/(app)/create/components/CustomMethodCardWizard";
import type { CustomMethodCardFieldBlock } from "../../lib/create/customMethodCardFieldBlocks";
import uploadWords from "../../messages/en/create/upload.json";
import { mockReducedMotion } from "../utils/reducedMotion";
import {
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";

const MEANING = "What does this value mean to your community?";
const SIGNALS = "Signals of violation";
const ADD = "Add your own section";

const text = (
  id: string,
  blockTitle: string,
  placeholderText = "",
): CustomMethodCardFieldBlock => ({
  kind: "text",
  id,
  blockTitle,
  placeholderText,
});

const OWN_SECTIONS = [
  text("facet-meaning", MEANING, "We share what we have."),
  text("facet-signals", SIGNALS),
];

const png = () =>
  new File(
    [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])],
    "shed.png",
    { type: "image/png" },
  );

let user: UserEvent;
const onFinalize = vi.fn<CustomMethodCardWizardProps["onFinalize"]>();
const onClose = vi.fn();
const onKeep = vi.fn();

const dialog = () => screen.getByRole("dialog");
const button = (name: string | RegExp) =>
  within(dialog()).getByRole("button", { name });
const press = (name: string | RegExp) => user.click(button(name));
const rows = () =>
  [...dialog().querySelectorAll<HTMLElement>('[id^="card-part-"]')].map((row) =>
    row.getAttribute("aria-label"),
  );
const savedBlocks = () => onFinalize.mock.calls[0]?.[0].fieldBlocks;

async function openSections(
  fieldBlocks: CustomMethodCardFieldBlock[] = OWN_SECTIONS,
  props: Partial<CustomMethodCardWizardProps> = {},
) {
  render(
    <CustomMethodCardWizard
      isOpen
      onClose={onClose}
      onFinalize={onFinalize}
      onKeep={onKeep}
      initialValues={{ title: "Sharing", description: "", fieldBlocks }}
      {...props}
    />,
  );
  await press("Next");
  await press("Next");
}

beforeEach(() => {
  user = userEvent.setup();
  onFinalize.mockReset();
  onClose.mockReset();
  onKeep.mockReset();
});

afterEach(cleanup);

describe("the sections of an own value", () => {
  it("asks for the name first and does not go on without it", async () => {
    render(
      <CustomMethodCardWizard
        isOpen
        onClose={onClose}
        onFinalize={onFinalize}
        onKeep={onKeep}
      />,
    );
    expect(button("Cancel")).toBeEnabled();
    expect(
      within(dialog()).queryByRole("button", { name: "Next" }),
    ).not.toBeInTheDocument();
    await user.type(
      within(dialog()).getByRole("textbox", {
        name: "What do you call your community’s new value?",
      }),
      "Sharing",
    );
    await press("Next");
    const description = within(dialog()).getByRole("textbox", {
      name: "How do you want to describe your new value?",
    });
    expect(description).toHaveAttribute("placeholder", "Value description");
    expect(description).toHaveAccessibleDescription(/0\/200/);
  });

  it("adds a section from the picker and saves it after the others", async () => {
    await openSections();
    expect(rows()).toEqual([MEANING, SIGNALS]);

    await press(ADD);
    await press("Choices");
    expect(
      within(dialog()).getByRole("heading", { name: "Choices" }),
    ).toHaveFocus();
    await user.type(
      within(dialog()).getByRole("textbox", { name: "Name this section" }),
      "What we lend",
    );
    await press("Add a choice");
    await user.type(
      within(dialog()).getAllByRole("textbox").at(-1)!,
      "Tools{Enter}",
    );
    await press("Done");

    expect(rows()).toEqual([MEANING, SIGNALS, "What we lend"]);
    expect(button("What we lend")).toHaveAccessibleDescription(/Tools/);

    await press("Save");
    expect(savedBlocks()?.at(-1)).toMatchObject({
      kind: "badges",
      blockTitle: "What we lend",
      options: ["Tools"],
    });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("shows the tick of a section a moment after it got words", async () => {
    mockReducedMotion(false);
    const mark = (name: string) =>
      button(name).querySelector("[data-mark]")?.getAttribute("data-mark");
    await openSections();
    expect(mark(MEANING)).toBe("finished");
    await press(SIGNALS);
    await user.type(
      within(dialog()).getAllByRole("textbox").at(-1)!,
      "Tools stay broken.",
    );
    await press("Done");
    expect(mark(MEANING)).toBe("finished");
    expect(mark(SIGNALS)).toBe("open");
    await waitFor(() => expect(mark(SIGNALS)).toBe("finished"));
    mockReducedMotion(true);
  });

  it("leaves out a section nobody wrote in", async () => {
    await openSections();
    await press(ADD);
    await press("Text");
    await press("Done");
    expect(rows()).toEqual([MEANING, SIGNALS]);
    expect(button(ADD)).toHaveFocus();
  });

  it("moves a section with named buttons and says where it is now", async () => {
    await openSections();
    await press(SIGNALS);
    expect(button(`Move ${SIGNALS} down`)).toBeDisabled();
    await press(`Move ${SIGNALS} up`);
    expect(
      within(dialog()).getByText(`${SIGNALS} is now 1 of 2.`),
    ).toBeInTheDocument();
    await press("Back to Sharing");
    expect(rows()).toEqual([SIGNALS, MEANING]);
    expect(button(SIGNALS)).toHaveFocus();
  });

  it("removes an added section but keeps meaning and signals", async () => {
    await openSections([...OWN_SECTIONS, text("own", "Lending", "Two weeks.")]);
    await press(MEANING);
    expect(
      within(dialog()).queryByRole("button", { name: "Remove" }),
    ).not.toBeInTheDocument();
    await user.clear(
      within(dialog()).getByRole("textbox", { name: "Name this section" }),
    );
    await press("Done");
    expect(rows()).toEqual([MEANING, SIGNALS, "Lending"]);

    await press("Lending");
    await press("Remove");
    expect(rows()).toEqual([MEANING, SIGNALS]);

    await press("Save");
    expect(savedBlocks()).toEqual(OWN_SECTIONS);
  });

  it("keeps what is written when Escape leaves a section, then asks", async () => {
    await openSections();
    await press(SIGNALS);
    await user.type(
      within(dialog()).getByRole("textbox", {
        name: "What does this section say?",
      }),
      "Hoarding.",
    );
    await user.keyboard("{Escape}");
    expect(button(SIGNALS)).toHaveAccessibleDescription(/Hoarding/);
    expect(onClose).not.toHaveBeenCalled();

    await user.keyboard("{Escape}");
    await user.click(await screen.findByRole("button", { name: "Discard" }));
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    expect(onFinalize).not.toHaveBeenCalled();
  });

  it("waits with Save until a file has arrived", async () => {
    let arrive: (_result: { url: string }) => void = () => {};
    await openSections(OWN_SECTIONS, {
      onPersistCustomUploadFile: () =>
        new Promise((resolve) => {
          arrive = resolve;
        }),
    });
    await press(ADD);
    await press("File");
    await user.upload(
      within(dialog()).getByLabelText("Choose a file for this section"),
      png(),
    );
    await press("Done");
    expect(button("File")).toHaveAccessibleDescription(/Uploading…/);
    expect(button("Save")).toBeDisabled();

    arrive({ url: "/api/uploads/shed.png" });
    await waitFor(() => expect(button("Save")).toBeEnabled());
    await press("Save");
    expect(savedBlocks()?.at(-1)).toMatchObject({
      kind: "upload",
      fileName: "shed.png",
      assetUrl: "/api/uploads/shed.png",
    });
  });

  it("says why a file was refused and still saves the section", async () => {
    await openSections(OWN_SECTIONS, {
      onPersistCustomUploadFile: () => Promise.reject(new Error("no")),
    });
    await press(ADD);
    await press("File");
    await user.type(
      within(dialog()).getByRole("textbox", { name: "Name this section" }),
      "Map of the shed",
    );
    await user.upload(
      within(dialog()).getByLabelText("Choose a file for this section"),
      png(),
    );
    expect(
      (await within(dialog()).findAllByText(uploadWords.errors.generic)).length,
    ).toBeGreaterThan(0);
    await press("Done");
    expect(button("Map of the shed")).toHaveAccessibleDescription(
      /No file yet/,
    );
    await press("Save");
    expect(savedBlocks()?.at(-1)).toMatchObject({
      blockTitle: "Map of the shed",
    });
  });
});
