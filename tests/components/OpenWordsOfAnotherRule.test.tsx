import type { ComponentType } from "react";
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
import { forgetStoredDraft, renderWithStoredDraft } from "../utils/test-utils";
import { CommunicationMethodsScreen } from "../../app/(app)/create/screens/card/CommunicationMethodsScreen";
import { FinalReviewScreen } from "../../app/(app)/create/screens/review/FinalReviewScreen";
import { CoreValuesSelectScreen } from "../../app/(app)/create/screens/select/CoreValuesSelectScreen";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  resetAnonymousDraftWriteTracking,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import { writeOpenCard } from "../../app/(app)/create/utils/openCardStorage";
import messages from "../../messages/en/index";

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const { cardDialog, coreValues, customMethodCardWizard, modalKebabMenu } =
  messages.create.customRule;
const { detailModal } = coreValues;
const SAVED_NORMS = "We answer within a day.";
const DRAFT = {
  title: "Tern Street Garden",
  selectedCoreValueIds: ["own", "trust"],
  coreValuesChipsSnapshot: [
    { id: "own", label: "Rest", state: "selected" },
    { id: "trust", label: "Trust", state: "selected" },
  ],
  coreValueDetailsByChipId: {
    own: { meaning: "We stop on Sundays.", signals: "Nobody calls." },
    trust: { meaning: "We keep promises.", signals: "Keys are shared." },
  },
  selectedCommunicationMethodIds: ["signal"],
  communicationMethodDetailsById: {
    signal: {
      corePrinciple: "One group for everyone.",
      logisticsAdmin: "Two people add members.",
      codeOfConduct: SAVED_NORMS,
    },
  },
};
const FINISHED_RULE = { ...DRAFT, editingPublishedRuleId: "rule-1" };
const WORDS = "Words nobody saved yet.";

function load(draft: object, Screen: ComponentType = FinalReviewScreen) {
  cleanup();
  resetAnonymousDraftWriteTracking();
  localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));
  renderWithStoredDraft(<Screen />);
}

const press = async (name: string) =>
  userEvent.click(await screen.findByRole("button", { name }));
const choose = async (name: string) => {
  await press(modalKebabMenu.triggerAriaLabel);
  await userEvent.click(await screen.findByRole("menuitem", { name }));
};
const type = (value: string) =>
  fireEvent.change(within(screen.getByRole("dialog")).getByRole("textbox"), {
    target: { value },
  });
const expectClosed = () =>
  waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

const typeInValue = async (name = "Rest") => {
  await press(name);
  await press(detailModal.meaningLabel);
  type(WORDS);
};
const typeInAgreement = async () => {
  await press("Signal");
  await press("Norms");
  type(WORDS);
};

const NOT_IN_RULE = { ...DRAFT, selectedCommunicationMethodIds: [] };
const openOnDeck = async (draft: object = NOT_IN_RULE) => {
  load(draft, CommunicationMethodsScreen);
  await waitFor(() =>
    fireEvent.click(document.querySelector('[data-card-id="signal"]')!),
  );
};

/** What is done to the same value or agreement of the other Rule. */
const valueSteps = {
  "opens and closes unchanged": async () => {
    await press("Rest");
    await press("Close");
    await expectClosed();
  },
  "is copied": async () => {
    await press("Rest");
    await choose(modalKebabMenu.items.duplicate);
    await screen.findByRole("dialog", {
      name: `Rest ${modalKebabMenu.duplicateTitleSuffix}`.replace("  ", " "),
    });
  },
  "goes through Customize unchanged": async () => {
    await press("Rest");
    await choose(modalKebabMenu.items.customize);
    await press("Next");
    await press("Next");
    await press(customMethodCardWizard.footer.finalize);
    await screen.findByRole("dialog", { name: "Rest" });
  },
  "is typed in and put back by hand": async () => {
    await typeInValue();
    type("We stop on Sundays.");
  },
};
const agreementSteps = {
  "opens and closes unchanged": async () => {
    await press("Signal");
    await press("Close");
    await expectClosed();
  },
  "has a section opened": async () => {
    await openOnDeck();
    await press("Norms");
    await press(cardDialog.done);
  },
  "is typed in and put back by hand": async () => {
    await typeInAgreement();
    type(SAVED_NORMS);
  },
  "is added to the Rule unchanged": async () => {
    await openOnDeck();
    await press(cardDialog.addToRule);
    await expectClosed();
  },
  "is deselected": async () => {
    await press("Signal");
    await press(cardDialog.deselect);
    await expectClosed();
  },
};

afterEach(() => {
  cleanup();
  forgetStoredDraft();
  localStorage.clear();
  sessionStorage.clear();
});

describe.each([
  ["a value", "Rest", typeInValue],
  ["an agreement", "Signal", typeInAgreement],
] as const)("unsaved words in %s of a finished Rule", (_kind, name, write) => {
  const expectWords = async () => {
    load(FINISHED_RULE);
    await screen.findByRole("button", { name, hidden: true });
    if (!screen.queryByRole("dialog")) await press(name);
    expect(await screen.findByText(WORDS)).toBeInTheDocument();
  };

  it.each(Object.entries(valueSteps))(
    "come back after a value of the draft %s",
    async (_step, run) => {
      load(FINISHED_RULE);
      await write();
      load(DRAFT);
      await run();
      await expectWords();
    },
  );

  it.each(Object.entries(agreementSteps))(
    "come back after an agreement of the draft %s",
    async (_step, run) => {
      load(FINISHED_RULE);
      await write();
      load(DRAFT);
      await run();
      await expectWords();
    },
  );
});

describe("unsaved words typed on another step of the same Rule", () => {
  it("come back after another value is typed in", async () => {
    load(DRAFT, CoreValuesSelectScreen);
    await typeInValue();
    load(DRAFT);
    await typeInValue("Trust");

    load(DRAFT, CoreValuesSelectScreen);
    await press("Rest");
    expect(await screen.findByText(WORDS)).toBeInTheDocument();
  });

  it("stay open there after the other step closes another value", async () => {
    load(DRAFT, CoreValuesSelectScreen);
    await typeInValue();
    load(DRAFT);
    await press("Trust");
    await press("Close");
    await expectClosed();

    load(DRAFT, CoreValuesSelectScreen);
    expect(
      await screen.findByRole("dialog", { name: "Rest" }),
    ).toHaveTextContent(WORDS);
  });

  it("show when the same value opens", async () => {
    load(DRAFT, CoreValuesSelectScreen);
    await typeInValue();
    load(DRAFT);
    await press("Rest");
    expect(await screen.findByText(WORDS)).toBeInTheDocument();
  });

  it("show when the same agreement opens", async () => {
    await openOnDeck(DRAFT);
    await press("Norms");
    type(WORDS);
    load(DRAFT);
    await press("Signal");
    expect(await screen.findByText(WORDS)).toBeInTheDocument();
  });
});

describe("a value opened before the one that waits to open again", () => {
  const wait = (id: string, label: string) => {
    load(DRAFT, CoreValuesSelectScreen);
    const words = (meaning: string) => ({
      label,
      details: { meaning, signals: "" },
      blocks: null,
    });
    const value = { id, opened: words(""), words: words(WORDS) };
    writeOpenCard({
      place: "core-values",
      value: { ...value, customized: null },
    });
  };

  it("leaves its words in it and nothing open", async () => {
    wait("trust", "Trust");
    await press("Rest");
    await press(detailModal.deselect);
    await expectClosed();
    await press("Trust");
    expect(await screen.findByText(WORDS)).toBeInTheDocument();
  });

  it("shows them when it is the same value", async () => {
    wait("own", "Rest");
    await press("Rest");
    expect(await screen.findByText(WORDS)).toBeInTheDocument();
  });
});
