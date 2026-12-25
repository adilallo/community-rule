import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import { useCreateFlow } from "../../app/(app)/create/context/CreateFlowContext";
import { useEditFinishedRule } from "../../app/(app)/create/hooks/useEditFinishedRule";
import { useAsyncConfirm } from "../../app/hooks/useAsyncConfirm";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import { CORE_VALUE_DETAILS_STORAGE_KEY } from "../../app/(app)/create/utils/coreValueDetailsLocalStorage";
import {
  clearCardWords,
  keepCopy,
  readCardWords,
} from "../../app/(app)/create/utils/openCardStorage";
import { createFlowStateForEditingPublishedRule } from "../../lib/create/beginEditingPublishedRule";
import {
  clearLastPublishedRule,
  writeLastPublishedRule,
} from "../../lib/create/lastPublishedRule";
import messages from "../../messages/en/index";
import {
  act,
  forgetStoredDraft,
  renderWithProviders,
  renderWithStoredDraft,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";

const readStagedLogo = vi.hoisted(() => vi.fn());
const clearStagedLogo = vi.hoisted(() => vi.fn());
vi.mock("../../lib/create/pendingCommunityAvatarUpload", () => ({
  readPendingCommunityAvatarFile: readStagedLogo,
  clearPendingCommunityAvatarFile: clearStagedLogo,
}));

const RULE = {
  id: "r1",
  title: "Oak Street Garden",
  summary: "We grow food on a shared lot.",
  document: {
    coreValues: [
      { chipId: "care", label: "Care", meaning: "We check in.", signals: "" },
    ],
  },
};
const EDIT = createFlowStateForEditingPublishedRule(RULE);
const OTHER: CreateFlowState = {
  title: "Mill Lane Tenants",
  communityContext: "We share one stairwell.",
};
const NEWER: CreateFlowState = { title: "River Repair Club" };
const PURPOSES = ["edit", "invite"] as const;
const outcome = vi.fn();

function Page() {
  const { state, updateState } = useCreateFlow();
  const { requestConfirm, confirmDialog } = useAsyncConfirm();
  const inHeader = useEditFinishedRule(requestConfirm);
  const onPage = useEditFinishedRule(requestConfirm);
  return (
    <>
      <output>{JSON.stringify(state)}</output>
      <button
        type="button"
        onClick={() => updateState({ title: `${state.title ?? "Club"}!` })}
      >
        type
      </button>
      {PURPOSES.map((purpose) => (
        <button
          key={purpose}
          type="button"
          onClick={() => void inHeader(purpose).then(outcome)}
        >
          {purpose}
        </button>
      ))}
      <button type="button" onClick={() => void onPage().then(outcome)}>
        second
      </button>
      {confirmDialog}
    </>
  );
}

const stored = () =>
  JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "null");
const store = (draft: CreateFlowState) =>
  localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));
const onScreen = (): CreateFlowState =>
  JSON.parse(document.querySelector("output")?.textContent ?? "{}");
/** Another tab's write, and the news of it that the browser sends here. */
const storeInOtherTab = (draft: CreateFlowState) =>
  act(async () => {
    store(draft);
    window.dispatchEvent(
      new StorageEvent("storage", { key: CREATE_FLOW_ANONYMOUS_KEY }),
    );
  });

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  clearCardWords();
  outcome.mockReset();
  readStagedLogo.mockReset().mockResolvedValue(null);
  clearStagedLogo.mockReset().mockResolvedValue(undefined);
  writeLastPublishedRule(RULE);
});

afterEach(() => {
  forgetStoredDraft();
  clearLastPublishedRule();
});

describe.each(PURPOSES)("opening a finished Rule to %s", (purpose) => {
  const copy = messages.draftQuestion;
  const click = (name: string) =>
    userEvent.click(screen.getByRole("button", { name, hidden: true }));
  const question = () =>
    screen.findByRole("dialog", { name: copy[purpose].title });
  const answer = async (name: string) =>
    userEvent.click(within(await question()).getByRole("button", { name }));
  const expectOutcome = async (isOpened: boolean) => {
    await waitFor(() => expect(outcome).toHaveBeenCalledWith(isOpened));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  };

  it("asks once when nothing changed, and leaves nothing of the draft", async () => {
    store(OTHER);
    keepCopy(undefined, {
      group: "communication",
      cardId: "signal",
      name: "Signal",
      summary: "",
      details: { corePrinciple: "", logisticsAdmin: "", codeOfConduct: "" },
      addedParts: [],
      visitedPartIds: [],
    });
    renderWithStoredDraft(<Page />);
    await click(purpose);
    await answer(copy[purpose].proceed);
    await expectOutcome(true);
    expect(onScreen()).toEqual(EDIT);
    expect(stored()).toEqual(EDIT);
    expect(readCardWords()).toBe("");
  });

  it("does not ask about this Rule as it is", async () => {
    store(EDIT);
    renderWithStoredDraft(<Page />);
    await click(purpose);
    await expectOutcome(true);
  });

  it.each<[string, () => Promise<void>]>([
    ["another tab wrote a draft", () => storeInOtherTab(NEWER)],
    [
      "another tab wrote a draft this page has not heard of",
      async () => store(NEWER),
    ],
    [
      "the details of a value changed",
      async () =>
        localStorage.setItem(
          CORE_VALUE_DETAILS_STORAGE_KEY,
          JSON.stringify({ care: { meaning: "New words.", signals: "" } }),
        ),
    ],
    [
      "a logo was picked",
      async () => {
        readStagedLogo.mockResolvedValue(new File(["x"], "logo.png"));
      },
    ],
  ])("asks again when %s, and no keeps it", async (_what, change) => {
    store(OTHER);
    renderWithStoredDraft(<Page />);
    await click(purpose);
    await question();
    await change();
    const newest = stored();
    await answer(copy[purpose].proceed);

    await waitFor(() => expect(readStagedLogo).toHaveBeenCalledTimes(2));
    await answer(copy.keep);
    await expectOutcome(false);
    expect(stored()).toEqual(newest);
    expect(clearStagedLogo).not.toHaveBeenCalled();
  });

  it("asks again when the page's own answers changed", async () => {
    // Nothing is stored here, as when the browser refuses storage.
    renderWithProviders(<Page />);
    await click("type");
    await click(purpose);
    await question();
    await click("type");
    await answer(copy[purpose].proceed);
    await waitFor(() => expect(readStagedLogo).toHaveBeenCalledTimes(2));
    await answer(copy.keep);
    await expectOutcome(false);
    expect(onScreen()).toEqual({ title: "Club!!" });
  });

  it("asks about a logo alone, and no keeps it", async () => {
    store({ ...EDIT, communityAvatarFileName: "logo.png" });
    readStagedLogo.mockResolvedValue(new File(["x"], "logo.png"));
    renderWithStoredDraft(<Page />);
    await click(purpose);
    await answer(copy.keep);
    await expectOutcome(false);
    expect(clearStagedLogo).not.toHaveBeenCalled();
    expect(onScreen().communityAvatarFileName).toBe("logo.png");
  });

  it("does not open the old Rule when another one took its place", async () => {
    store(OTHER);
    renderWithStoredDraft(<Page />);
    await click(purpose);
    await question();
    writeLastPublishedRule({ ...RULE, id: "r2", title: "Fern Street Pantry" });
    await answer(copy[purpose].proceed);
    await expectOutcome(false);
    expect(stored()).toEqual(OTHER);
    expect(onScreen()).toMatchObject(OTHER);
  });

  it("opens the Rule as it is by the time of the answer", async () => {
    store(OTHER);
    renderWithStoredDraft(<Page />);
    await click(purpose);
    await question();
    writeLastPublishedRule({ ...RULE, title: "Oak Street Orchard" });
    await answer(copy[purpose].proceed);
    await expectOutcome(true);
    expect(onScreen().title).toBe("Oak Street Orchard");
  });

  it("asks one question when both buttons are pressed", async () => {
    store(OTHER);
    renderWithStoredDraft(<Page />);
    await click(purpose);
    await click("second");
    await waitFor(() => expect(outcome).toHaveBeenCalledWith(false));
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    outcome.mockReset();
    await answer(copy[purpose].proceed);
    await expectOutcome(true);
    expect(outcome).toHaveBeenCalledTimes(1);

    // The next press works again.
    await click("second");
    await waitFor(() => expect(outcome).toHaveBeenCalledTimes(2));
  });

  it("can be pressed again after its page went away unanswered", async () => {
    store(OTHER);
    const { unmount } = renderWithStoredDraft(<Page />);
    await click(purpose);
    await question();
    unmount();
    renderWithStoredDraft(<Page />);
    await click(purpose);
    expect(await question()).toBeVisible();
  });
});
