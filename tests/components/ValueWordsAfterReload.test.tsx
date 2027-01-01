import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { mockReducedMotion } from "../utils/reducedMotion";
import {
  dispatchBeforeUnload,
  renderWithStoredDraft,
} from "../utils/test-utils";
import { FinalReviewScreen } from "../../app/(app)/create/screens/review/FinalReviewScreen";
import { CoreValuesSelectScreen } from "../../app/(app)/create/screens/select/CoreValuesSelectScreen";
import { useValueEditor } from "../../app/(app)/create/hooks/useValueEditor";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  resetAnonymousDraftWriteTracking,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import {
  clearCardWords,
  clearCardWordsOf,
  saveCardWordsFor,
  takeBackCardWordsSavedFor,
} from "../../app/(app)/create/utils/openCardStorage";
import messages from "../../messages/en/index";

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const { coreValues, customMethodCardWizard, modalKebabMenu } =
  messages.create.customRule;
const { detailModal, tools } = coreValues;
const { steps, footer, fieldModals } = customMethodCardWizard;
const DRAFT = {
  title: "Tern Street Garden",
  selectedCoreValueIds: ["own", "trust"],
  coreValuesChipsSnapshot: [
    { id: "own", label: "Rest", state: "selected" },
    { id: "trust", label: "Trust", state: "selected" },
  ],
  coreValueDetailsByChipId: {
    own: { meaning: "We stop on Sundays.", signals: "Nobody calls." },
  },
};
const NEW_WORDS = "We stop on Mondays.";

const screens = {
  "the values step": CoreValuesSelectScreen,
  "final review": FinalReviewScreen,
};
type Place = keyof typeof screens;

const storeDraft = (draft: object = DRAFT) =>
  localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));
const storedDraft = () =>
  JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}");

function load(place: Place = "the values step") {
  cleanup();
  resetAnonymousDraftWriteTracking();
  const Screen = screens[place];
  return renderWithStoredDraft(<Screen />);
}

const button = (name: string) => screen.getByRole("button", { name });
const press = async (name: string) =>
  userEvent.click(await screen.findByRole("button", { name }));
const type = (name: string, value: string) =>
  fireEvent.change(
    within(screen.getByRole("dialog")).getByRole("textbox", { name }),
    { target: { value } },
  );
const typeMeaning = async (words = NEW_WORDS) => {
  await press(detailModal.meaningLabel);
  type(detailModal.meaningLabel, words);
};
const expectClosed = () =>
  waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
const openCustomize = async () => {
  await press(modalKebabMenu.triggerAriaLabel);
  await userEvent.click(
    await screen.findByRole("menuitem", {
      name: modalKebabMenu.items.customize,
    }),
  );
};

afterEach(() => {
  vi.restoreAllMocks();
  mockReducedMotion(true);
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  clearCardWords();
  resetAnonymousDraftWriteTracking();
});

describe("words typed in a value", () => {
  it.each(["the values step", "final review"] as const)(
    "are there again after a reload of %s, and only Save puts them in the Rule",
    async (place) => {
      storeDraft();
      load(place);
      await press("Rest");
      await typeMeaning();

      load(place);
      expect(await screen.findByText(NEW_WORDS)).toBeInTheDocument();
      expect(storedDraft().coreValueDetailsByChipId.own.meaning).toBe(
        "We stop on Sundays.",
      );
      await press(detailModal.save);
      await expectClosed();
      await waitFor(() =>
        expect(storedDraft().coreValueDetailsByChipId.own.meaning).toBe(
          NEW_WORDS,
        ),
      );

      load(place);
      await screen.findByRole("button", { name: "Rest" });
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    },
  );

  it("are there again on a value of the library that is not in the Rule yet", async () => {
    storeDraft();
    load();
    await press("Accountability");
    await typeMeaning();

    load();
    expect(await screen.findByText(NEW_WORDS)).toBeInTheDocument();
    expect(storedDraft().selectedCoreValueIds).toEqual(["own", "trust"]);
    await press(detailModal.addToRule);
    await expectClosed();
    await waitFor(() =>
      expect(storedDraft()).toMatchObject({
        selectedCoreValueIds: ["accountability", "own", "trust"],
        coreValueDetailsByChipId: { accountability: { meaning: NEW_WORDS } },
      }),
    );
  });

  it("are there again under the name the community typed", async () => {
    storeDraft();
    load();
    await press(tools.write);
    await userEvent.type(
      screen.getByRole("textbox", { name: tools.writePlaceholder }),
      "Slowness{Enter}",
    );
    await typeMeaning();

    load();
    expect(
      await screen.findByRole("dialog", { name: "Slowness" }),
    ).toHaveTextContent(NEW_WORDS);
    await press(detailModal.addToRule);
    await expectClosed();
    await waitFor(() =>
      expect(storedDraft().coreValuesChipsSnapshot[0].label).toBe("Slowness"),
    );
  });

  it("are gone for good after Discard", async () => {
    storeDraft();
    load();
    await press("Rest");
    await typeMeaning();

    load();
    await press("Close");
    await press("Discard");
    await expectClosed();
    await press("Rest");
    expect(screen.getByText("We stop on Sundays.")).toBeInTheDocument();
    await press("Close");
    await expectClosed();

    load();
    await screen.findByRole("button", { name: "Rest" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("are gone for good after Discard in the section they were typed in", async () => {
    storeDraft();
    load();
    await press("Rest");
    await typeMeaning();
    await press(detailModal.backToValue.replace("{value}", "Rest"));
    await press("Discard");

    load();
    await screen.findByRole("button", { name: "Rest" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("stay in the value after a reload and Keep", async () => {
    storeDraft();
    load();
    await press("Accountability");
    await typeMeaning();

    load();
    await press("Close");
    await press("Keep");
    await expectClosed();
    expect(button("Accountability")).toHaveFocus();
    await press("Accountability");
    expect(screen.getByText(NEW_WORDS)).toBeInTheDocument();
    expect(button(detailModal.addToRule)).toBeInTheDocument();
  });

  it("are not taken out of the Rule by six picks made in another tab", async () => {
    storeDraft();
    load();
    await press("Accountability");
    await typeMeaning();

    const six = ["own", "trust", "agency", "care", "ecology", "consensus"];
    storeDraft({ ...DRAFT, selectedCoreValueIds: six });
    load();
    await press(detailModal.addToRule);
    await expectClosed();
    await press("Rest");
    await press("Close");
    await waitFor(() =>
      expect(storedDraft()).toMatchObject({
        selectedCoreValueIds: six,
        coreValueDetailsByChipId: { accountability: { meaning: NEW_WORDS } },
      }),
    );
  });

  it.each([
    ["finishing or a new Rule", () => clearCardWordsOf(undefined)],
    ["logging out", () => clearCardWords("maya")],
  ])("go with %s", async (_, clear) => {
    storeDraft();
    load();
    await press("Rest");
    await typeMeaning();
    cleanup();
    clear();

    load();
    await press("Rest");
    expect(screen.getByText("We stop on Sundays.")).toBeInTheDocument();
  });

  it.each(["Accountability", "Slowness"])(
    "wait for a saved draft, also on %s",
    async (name) => {
      storeDraft();
      load();
      const open = async () => {
        await press(tools.write);
        await userEvent.type(
          screen.getByRole("textbox", { name: tools.writePlaceholder }),
          `${name}{Enter}`,
        );
      };
      await open();
      await typeMeaning();
      cleanup();
      saveCardWordsFor("maya");

      load();
      await open();
      expect(screen.queryByText(NEW_WORDS)).not.toBeInTheDocument();
      await press("Close");
      await expectClosed();
      cleanup();
      takeBackCardWordsSavedFor("maya");

      load();
      await open();
      expect(await screen.findByText(NEW_WORDS)).toBeInTheDocument();
    },
  );
});

function OneValue() {
  const { openValue, areWordsStored, dialogs } = useValueEditor({
    showRemoved: vi.fn(),
    findValue: () => null,
  });
  return (
    <>
      <button
        onClick={() => openValue({ id: "own", inRule: true, label: "Rest" })}
      >
        Rest
      </button>
      <output>{areWordsStored ? "stored" : "not stored"}</output>
      {dialogs}
    </>
  );
}

it("says when the browser refuses to store typed words, and asks before a reload", async () => {
  storeDraft();
  renderWithStoredDraft(<OneValue />);
  await press("Rest");
  const refuse = vi.spyOn(Storage.prototype, "setItem");
  refuse.mockImplementation(() => {
    throw new Error("full");
  });
  await typeMeaning();
  expect(screen.getByText("not stored")).toBeInTheDocument();
  expect(dispatchBeforeUnload()).toBe(true);

  refuse.mockRestore();
  type(detailModal.meaningLabel, `${NEW_WORDS} All of us.`);
  expect(screen.getByText("stored")).toBeInTheDocument();
});

describe("words typed under Customize", () => {
  const type3 = async () => {
    await press("Rest");
    await openCustomize();
    type(steps[1].existingTitle, "Rest days");
    await press("Next");
    type(steps[2].existingTitle, "A day without work.");
    await press("Next");
    await press(detailModal.meaningLabel);
    type(fieldModals.text.contentLabel, NEW_WORDS);
  };

  it("are there again after a reload, and Save puts them in the Rule", async () => {
    storeDraft();
    load();
    await type3();

    load();
    expect(
      await screen.findByRole("textbox", { name: steps[1].existingTitle }),
    ).toHaveValue("Rest days");
    await press("Next");
    expect(
      screen.getByRole("textbox", { name: steps[2].existingTitle }),
    ).toHaveValue("A day without work.");
    await press("Next");
    expect(screen.getByText(NEW_WORDS)).toBeInTheDocument();
    expect(storedDraft().coreValueDetailsByChipId.own.meaning).toBe(
      "We stop on Sundays.",
    );
    await press(footer.finalize);
    await waitFor(() =>
      expect(storedDraft().coreValueDetailsByChipId.own).toEqual({
        meaning: NEW_WORDS,
        signals: "Nobody calls.",
        supportText: "A day without work.",
      }),
    );
  });

  it("are gone for good after Discard there, and the value's own stay", async () => {
    storeDraft();
    load();
    await press("Rest");
    await typeMeaning("Typed in the value.");
    await press(detailModal.save);
    await openCustomize();
    type(steps[1].existingTitle, "Rest days");

    load();
    await screen.findByDisplayValue("Rest days");
    await press("Close");
    await press("Discard");
    expect(await screen.findByText("Typed in the value.")).toBeInTheDocument();

    load();
    expect(await screen.findByText("Typed in the value.")).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Rest" })).toBeInTheDocument();
  });
});
