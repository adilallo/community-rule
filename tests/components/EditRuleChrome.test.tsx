import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import {
  keepCopy,
  keepValue,
  hasCardWordsOf,
  readKeptCopies,
  readKeptValue,
} from "../../app/(app)/create/utils/openCardStorage";
import {
  readLastPublishedRule,
  writeLastPublishedRule,
} from "../../lib/create/lastPublishedRule";
import { createFlowStateForEditingPublishedRule } from "../../lib/create/beginEditingPublishedRule";
import { deleteServerDraft, updatePublishedRule } from "../../lib/create/api";
import {
  act,
  cleanup,
  dispatchBeforeUnload,
  renderWithProviders as render,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";

const nav = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  pathname: "/create/edit-rule",
  search: "",
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: nav.push,
    replace: nav.replace,
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(nav.search),
}));

vi.mock("../../lib/create/api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../lib/create/api")>();
  return {
    ...actual,
    fetchAuthSession: vi.fn(async () => ({ user: null })),
    loadPublishedRuleDetail: vi.fn(async () => ({
      ok: true as const,
      detail: { viewerIsOwner: true, rule },
    })),
    updatePublishedRule: vi.fn(async () => ({ ok: true as const })),
    deleteServerDraft: vi.fn(async () => true),
  };
});

const rule = {
  id: "rule-1",
  title: "Juniper Street Food Share",
  document: {
    sections: [
      {
        categoryName: "Values",
        entries: [{ title: "Solidarity", body: "We share what we have." }],
      },
    ],
  },
};

const storedDraft = () =>
  JSON.parse(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}");

async function openTheEdit(
  changes: object = { title: "Juniper Street Kitchen" },
) {
  localStorage.setItem(
    CREATE_FLOW_ANONYMOUS_KEY,
    JSON.stringify({
      ...createFlowStateForEditingPublishedRule(rule),
      ...changes,
    }),
  );
  writeLastPublishedRule(rule);
  render(
    <CreateFlowLayoutClient>
      <div>step</div>
    </CreateFlowLayoutClient>,
  );
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Save changes" })).toBeEnabled(),
  );
}

const findQuestion = () =>
  screen.findByRole("dialog", { name: "Leave without saving?" });

/** With changes, the next page takes the place of the entry that makes Back ask. */
const opened = () =>
  [...nav.push.mock.calls, ...nav.replace.mock.calls].map(([href]) => href);

/** One card and one value with words that are only in this browser. */
function keepWords(ruleId?: string) {
  keepCopy(ruleId, {
    group: "communication",
    cardId: "signal",
    name: "Signal",
    summary: "Ask Ana first.",
    details: { corePrinciple: "", logisticsAdmin: "", codeOfConduct: "" },
    addedParts: [],
    visitedPartIds: [],
  });
  keepValue(ruleId, "ecology", {
    details: { meaning: "We tend the soil.", signals: "" },
    blocks: null,
  });
}

const keptWords = (ruleId?: string) => [
  ...readKeptCopies(ruleId, "communication").map((copy) => copy.summary),
  readKeptValue(ruleId, "ecology")?.details.meaning,
];

const KEPT = ["Ask Ana first.", "We tend the soil."];
const GONE = [undefined];

async function openTheDescription(communityContext?: string) {
  localStorage.setItem(
    CREATE_FLOW_ANONYMOUS_KEY,
    JSON.stringify({
      ...createFlowStateForEditingPublishedRule(rule),
      ...(communityContext ? { communityContext } : {}),
    }),
  );
  writeLastPublishedRule(rule);
  render(
    <CreateFlowLayoutClient>
      <div>step</div>
    </CreateFlowLayoutClient>,
  );
  const confirm = await screen.findByRole("button", {
    name: "Confirm description",
  });
  await waitFor(() => expect(confirm).toBeEnabled());
  return { user: userEvent.setup(), confirm };
}

describe("header and footer of Edit your Rule", () => {
  beforeEach(() => {
    nav.push.mockReset();
    nav.replace.mockReset();
    vi.mocked(updatePublishedRule).mockClear();
    vi.mocked(deleteServerDraft).mockClear();
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    sessionStorage.clear();
  });

  it("has Cancel and Save changes, no progress bar and no way out in the header", async () => {
    await openTheEdit();
    expect(
      screen.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["Cancel", "Save changes"]);
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("Cancel asks, and Leave drops the changes", async () => {
    const user = userEvent.setup();
    await openTheEdit();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    const question = await findQuestion();
    expect(question).toHaveTextContent(
      "You will lose your changes. The Rule stays as it was.",
    );
    expect(opened()).toEqual([]);
    await user.click(within(question).getByRole("button", { name: "Leave" }));
    await waitFor(() => expect(opened()).toEqual(["/create/completed"]));
    expect(updatePublishedRule).not.toHaveBeenCalled();
    expect(deleteServerDraft).not.toHaveBeenCalled();
    expect(readLastPublishedRule()?.title).toBe("Juniper Street Food Share");
    await waitFor(() => expect(storedDraft()).toEqual({}));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(dispatchBeforeUnload()).toBe(false);
  });

  it("Keep editing leaves the page as it was", async () => {
    const user = userEvent.setup();
    await openTheEdit();
    const cancel = screen.getByRole("button", { name: "Cancel" });
    await user.click(cancel);
    await user.click(
      within(await findQuestion()).getByRole("button", {
        name: "Keep editing",
      }),
    );
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(opened()).toEqual([]);
    expect(storedDraft().title).toBe("Juniper Street Kitchen");
    expect(cancel).toHaveFocus();
    expect(dispatchBeforeUnload()).toBe(true);
  });

  it("the logo asks too, and opens Home after Leave", async () => {
    const user = userEvent.setup();
    await openTheEdit();
    await user.click(screen.getByRole("link", { name: "CommunityRule" }));
    const question = await findQuestion();
    expect(opened()).toEqual([]);
    await user.click(within(question).getByRole("button", { name: "Leave" }));
    await waitFor(() => expect(opened()).toEqual(["/"]));
    await waitFor(() => expect(storedDraft()).toEqual({}));
  });

  it("the browser's Back asks too, again and again", async () => {
    const user = userEvent.setup();
    await openTheEdit();
    for (let press = 0; press < 2; press += 1) {
      // The page puts its entry for Back in again a frame after the question.
      await waitFor(() =>
        expect(window.history.state?.createFlowDialog).toBeDefined(),
      );
      act(() => window.history.back());
      const question = await findQuestion();
      expect(opened()).toEqual([]);
      await user.click(
        within(question).getByRole("button", { name: "Keep editing" }),
      );
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    }
    expect(storedDraft().title).toBe("Juniper Street Kitchen");
  });

  it.each([
    ["a new name", { title: "Juniper Street Kitchen" }, true],
    ["a new description", { communityContext: "We cook together." }, true],
    ["no name", { title: "" }, true],
    ["a value taken out", { selectedCoreValueIds: [] }, true],
    [
      "an agreement added",
      { selectedCommunicationMethodIds: ["signal"] },
      true,
    ],
    ["nothing", {}, false],
    ["spaces around the name", { title: " Juniper Street Food Share " }, false],
  ])(
    "with %s changed, a closed tab and Cancel ask: %s",
    async (_name, changes, asks) => {
      const user = userEvent.setup();
      await openTheEdit(changes);
      await waitFor(() => expect(dispatchBeforeUnload()).toBe(asks));
      await user.click(screen.getByRole("button", { name: "Cancel" }));
      if (asks) {
        await findQuestion();
        expect(opened()).toEqual([]);
        return;
      }
      expect(opened()).toEqual(["/create/completed"]);
      expect(screen.queryByRole("dialog")).toBeNull();
      await waitFor(() => expect(storedDraft()).toEqual({}));
    },
  );

  it("Cancel asks when words kept on a closed agreement would go", async () => {
    const user = userEvent.setup();
    keepValue("rule-1", "ecology", {
      details: { meaning: "We tend the soil.", signals: "" },
      blocks: null,
    });
    await openTheEdit({});
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    const question = await findQuestion();
    expect(hasCardWordsOf("rule-1")).toBe(true);
    await user.click(within(question).getByRole("button", { name: "Leave" }));
    await waitFor(() => expect(opened()).toEqual(["/create/completed"]));
    expect(hasCardWordsOf("rule-1")).toBe(false);
  });

  it.each([
    [
      "Cancel",
      () => userEvent.click(screen.getByRole("button", { name: "Cancel" })),
      "/create/completed",
    ],
    [
      "the logo",
      () =>
        userEvent.click(screen.getByRole("link", { name: "CommunityRule" })),
      "/",
    ],
    ["Back", async () => act(() => window.history.back()), "/create/completed"],
  ])(
    "Leave through %s drops the kept words of this Rule only",
    async (_name, leave, next) => {
      keepWords("rule-1");
      keepWords("rule-2");
      // The draft that Save and exit put on the account.
      keepWords();
      await openTheEdit();
      await leave();
      const question = await findQuestion();
      expect(keptWords("rule-1")).toEqual(KEPT);
      await userEvent.click(
        within(question).getByRole("button", { name: "Leave" }),
      );
      await waitFor(() => expect(opened()).toEqual([next]));
      expect(keptWords("rule-1")).toEqual(GONE);
      expect(keptWords("rule-2")).toEqual(KEPT);
      expect(keptWords()).toEqual(KEPT);
      await waitFor(() => expect(storedDraft()).toEqual({}));
    },
  );

  it.each([
    ["another finished Rule", "rule-2"],
    ["the draft on the account", undefined],
  ])(
    "Cancel asks nothing when only words of %s are kept, and they stay",
    async (_name, ruleId) => {
      keepWords(ruleId);
      await openTheEdit({});
      await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
      await waitFor(() => expect(opened()).toEqual(["/create/completed"]));
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(keptWords(ruleId)).toEqual(KEPT);
    },
  );

  it("Leave takes the changes off the account they were continued from", async () => {
    const user = userEvent.setup();
    await openTheEdit({
      title: "Juniper Street Kitchen",
      serverDraftRevision: "2026-12-29T08:00:00.000Z",
    });
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(
      within(await findQuestion()).getByRole("button", { name: "Leave" }),
    );
    await waitFor(() => expect(deleteServerDraft).toHaveBeenCalledOnce());
    expect(vi.mocked(deleteServerDraft).mock.calls[0]).toContain(
      "2026-12-29T08:00:00.000Z",
    );
  });

  it("Leave does not touch a different draft another tab has put here", async () => {
    const user = userEvent.setup();
    keepWords("rule-1");
    await openTheEdit();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    const question = await findQuestion();
    keepWords();
    const other = JSON.stringify({ title: "Willow Lane Library" });
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, other);
    await user.click(within(question).getByRole("button", { name: "Leave" }));
    await waitFor(() => expect(opened()).toEqual(["/create/completed"]));
    expect(storedDraft().title).toBe("Willow Lane Library");
    expect(keptWords()).toEqual(KEPT);
    expect(keptWords("rule-1")).toEqual(GONE);
  });

  it("Leave drops only this Rule's words when the page already shows another tab's draft", async () => {
    keepWords("rule-1");
    await openTheEdit();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    const question = await findQuestion();
    keepWords();
    localStorage.setItem(
      CREATE_FLOW_ANONYMOUS_KEY,
      // With the same agreements, or the page would fill in the Rule again.
      JSON.stringify({
        ...createFlowStateForEditingPublishedRule(rule),
        editingPublishedRuleId: undefined,
        title: "Willow Lane Library",
      }),
    );
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", { key: CREATE_FLOW_ANONYMOUS_KEY }),
      );
    });
    await userEvent.click(
      within(question).getByRole("button", { name: "Leave" }),
    );
    await waitFor(() => expect(opened()).toEqual(["/create/completed"]));
    expect(storedDraft().title).toBe("Willow Lane Library");
    expect(keptWords()).toEqual(KEPT);
    expect(keptWords("rule-1")).toEqual(GONE);
  });

  it("Save changes saves the edit and leaves no draft", async () => {
    const user = userEvent.setup();
    await openTheEdit();
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(opened()).toEqual(["/create/completed?ruleId=rule-1&saved=1"]),
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(dispatchBeforeUnload()).toBe(false);
    expect(updatePublishedRule).toHaveBeenCalledWith(
      "rule-1",
      expect.objectContaining({ title: "Juniper Street Kitchen" }),
    );
    await waitFor(() => expect(storedDraft()).toEqual({}));
  });

  it("after a save that failed, Back and a closed tab still ask", async () => {
    vi.mocked(updatePublishedRule).mockResolvedValueOnce({
      ok: false,
      status: 503,
      error: "",
    });
    const user = userEvent.setup();
    await openTheEdit();
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await screen.findByText(
      "Your changes did not save. Check your connection and try again.",
    );
    expect(opened()).toEqual([]);
    expect(dispatchBeforeUnload()).toBe(true);
    act(() => window.history.back());
    await user.click(
      within(await findQuestion()).getByRole("button", {
        name: "Keep editing",
      }),
    );
    expect(storedDraft().title).toBe("Juniper Street Kitchen");
  });
});

describe("adding a description to a finished Rule", () => {
  beforeEach(() => {
    nav.pathname = "/create/community-context";
    nav.search = "reviewReturn=completed";
    nav.push.mockReset();
    vi.mocked(updatePublishedRule).mockClear();
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
    nav.pathname = "/create/edit-rule";
    nav.search = "";
    localStorage.clear();
    sessionStorage.clear();
  });

  it("has Exit, Back and Confirm description, and no progress bar", async () => {
    await openTheDescription();
    const names = ["Exit", "Back", "Confirm description"];
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(names.length);
    names.forEach((name, at) => expect(buttons[at]).toHaveAccessibleName(name));
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("saves the description to the finished Rule", async () => {
    const { user, confirm } = await openTheDescription("We cook together.");
    await user.click(confirm);
    await waitFor(() =>
      expect(nav.push).toHaveBeenCalledWith(
        "/create/completed?ruleId=rule-1&saved=1",
      ),
    );
    expect(updatePublishedRule).toHaveBeenCalledExactlyOnceWith(
      "rule-1",
      expect.objectContaining({ summary: "We cook together." }),
    );
  });

  it.each([
    ["Confirm description without words", undefined, "Confirm description"],
    ["Back", "We cook together.", "Back"],
  ])("goes back and saves nothing with %s", async (_name, words, button) => {
    const { user } = await openTheDescription(words);
    await user.click(screen.getByRole("button", { name: button }));
    expect(nav.push).toHaveBeenCalledWith("/create/completed");
    expect(updatePublishedRule).not.toHaveBeenCalled();
    await waitFor(() => expect(storedDraft()).toEqual({}));
  });

  it("Exit without words opens Home and leaves the words kept on cards", async () => {
    keepWords("rule-1");
    keepWords("rule-2");
    keepWords(undefined);
    const { user } = await openTheDescription();
    await user.click(screen.getByRole("button", { name: "Exit" }));
    await waitFor(() => expect(nav.push).toHaveBeenCalledWith("/"));
    await waitFor(() => expect(storedDraft()).toEqual({}));
    for (const ruleId of ["rule-1", "rule-2", undefined]) {
      expect(keptWords(ruleId)).toEqual(KEPT);
    }
  });
});
