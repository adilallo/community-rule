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
  hasCardWordsOf,
} from "../../app/(app)/create/utils/openCardStorage";
import { createFlowStateForEditingPublishedRule } from "../../lib/create/beginEditingPublishedRule";
import {
  clearLastPublishedRule,
  writeLastPublishedRule,
} from "../../lib/create/lastPublishedRule";
import messages from "../../messages/en/index";
import {
  keepWordsOf,
  keepWordsSavedFor,
  ownersOfKeptWords,
} from "../utils/keptWords";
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
const LOGIN_TITLE = messages.pages.login.title;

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
    expect(hasCardWordsOf(undefined)).toBe(false);
  });

  it.each<[string, CreateFlowState, string[]]>([
    ["a new draft", OTHER, ["r1", "r2", "saved for u1"]],
    [
      "changes to another Rule",
      { ...OTHER, editingPublishedRuleId: "r2" },
      ["r1", "draft", "saved for u1"],
    ],
    [
      "changes to this Rule",
      { ...EDIT, title: "Oak Street Orchard" },
      ["r2", "draft", "saved for u1"],
    ],
  ])("over %s, only that draft's kept words go", async (_what, ends, stay) => {
    store(ends);
    keepWordsOf("r1", "r2", undefined);
    keepWordsSavedFor("u1");
    renderWithStoredDraft(<Page />);
    await click(purpose);
    await answer(copy[purpose].proceed);
    await expectOutcome(true);
    expect(ownersOfKeptWords()).toEqual(stay);
  });

  it("asks once although words on another Rule's card changed", async () => {
    store(OTHER);
    renderWithStoredDraft(<Page />);
    await click(purpose);
    await question();
    keepWordsOf("r2");
    await answer(copy[purpose].proceed);
    await expectOutcome(true);
    expect(ownersOfKeptWords()).toEqual(["r2"]);
  });

  describe("with the draft saved in the account", () => {
    const SAVED: CreateFlowState = { ...OTHER, serverDraftRevision: "one" };
    const account = vi.fn<() => Promise<Response>>();

    beforeEach(() => {
      vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
      account
        .mockReset()
        .mockImplementation(async () =>
          Response.json({ draft: { payload: OTHER, updatedAt: "one" } }),
        );
      vi.stubGlobal("fetch", account);
    });
    afterEach(() => {
      vi.unstubAllEnvs();
      vi.unstubAllGlobals();
    });

    it("does not ask, as nothing is lost, and leaves all kept words", async () => {
      store(SAVED);
      keepWordsOf("r1", "r2");
      renderWithStoredDraft(<Page />);
      await click(purpose);
      await expectOutcome(true);
      expect(onScreen()).toEqual(EDIT);
      expect(ownersOfKeptWords()).toEqual(["r1", "r2"]);
    });

    it.each<[string, CreateFlowState, () => void]>([
      [
        "an answer is not saved yet",
        { ...SAVED, title: "Mill Lane" },
        () => {},
      ],
      [
        "the account holds another version",
        { ...SAVED, serverDraftRevision: "none of these" },
        () => {},
      ],
      ["nobody knows which version is here", OTHER, () => {}],
      ["words are kept on its cards", SAVED, () => keepWordsOf(undefined)],
      [
        "a logo is not uploaded yet",
        SAVED,
        () => readStagedLogo.mockResolvedValue(new File(["x"], "logo.png")),
      ],
      [
        "the account cannot be read",
        SAVED,
        () =>
          account.mockImplementation(
            async () => new Response(null, { status: 503 }),
          ),
      ],
      [
        "the login has ended",
        SAVED,
        () =>
          account.mockImplementation(
            async () => new Response(null, { status: 401 }),
          ),
      ],
      [
        "the account has no draft any more",
        SAVED,
        () =>
          account.mockImplementation(async () =>
            Response.json({ draft: null }),
          ),
      ],
    ])("asks when %s", async (_what, draft, arrange) => {
      store(draft);
      arrange();
      renderWithStoredDraft(<Page />);
      await click(purpose);
      expect(await question()).toBeVisible();
      expect(stored()).toEqual(draft);
    });

    it("asks when the page shows an answer that is not stored", async () => {
      renderWithProviders(<Page />);
      await click("type");
      await click(purpose);
      expect(await question()).toBeVisible();
    });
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

describe.each(PURPOSES)("opening a copy to %s", (purpose) => {
  const session = vi.fn<() => Promise<Response>>();
  const click = (name: string) =>
    userEvent.click(screen.getByRole("button", { name, hidden: true }));
  const login = () => screen.findByRole("dialog", { name: LOGIN_TITLE });
  const opened = () => outcome.mock.calls.map(([isOpened]) => isOpened);

  beforeEach(() => {
    session.mockReset();
    vi.stubGlobal("fetch", session);
    writeLastPublishedRule({ ...RULE, copiedFromTitle: "Elm Street Garden" });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("asks for a login to the invited address, and loads nothing", async () => {
    session.mockResolvedValue(
      Response.json({ user: null, invitedEmail: "ro@example.org" }),
    );
    renderWithStoredDraft(<Page />);
    await click(purpose);
    expect(within(await login()).getByRole("textbox")).toHaveValue(
      "ro@example.org",
    );
    expect(opened()).toEqual([false]);
    expect(stored()).toBeNull();
  });

  it("does not ask someone who is logged in", async () => {
    session.mockResolvedValue(
      Response.json({ user: { id: "u1", email: "ana@example.org" } }),
    );
    renderWithStoredDraft(<Page />);
    await click(purpose);
    await waitFor(() => expect(opened()).toEqual([true]));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onScreen()).toEqual(EDIT);
  });

  it.each<[string, () => Promise<Response>]>([
    ["has no connection", () => Promise.reject(new TypeError("offline"))],
    ["is refused", async () => new Response(null, { status: 503 })],
  ])("still opens when the login check %s", async (_what, answer) => {
    session.mockImplementation(answer);
    renderWithStoredDraft(<Page />);
    await click(purpose);
    await waitFor(() => expect(opened()).toEqual([true]));
    expect(onScreen()).toEqual(EDIT);
  });

  it("opens no login on the next page when this one was left", async () => {
    let answer: (_response: Response) => void = () => {};
    session.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    const { rerender } = renderWithStoredDraft(<Page />);
    await click(purpose);
    rerender(<p>Next page</p>);
    answer(Response.json({ user: null }));
    await waitFor(() => expect(opened()).toEqual([false]));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does not check the login for a Rule that is no copy", async () => {
    writeLastPublishedRule(RULE);
    renderWithStoredDraft(<Page />);
    await click(purpose);
    await waitFor(() => expect(opened()).toEqual([true]));
    expect(session).not.toHaveBeenCalled();
  });
});
