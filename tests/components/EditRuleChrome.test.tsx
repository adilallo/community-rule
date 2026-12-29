import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import {
  keepValue,
  readCardWords,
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
    expect(readCardWords()).not.toBe("");
    await user.click(within(question).getByRole("button", { name: "Leave" }));
    await waitFor(() => expect(opened()).toEqual(["/create/completed"]));
    expect(readCardWords()).toBe("");
  });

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
    await openTheEdit();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    const question = await findQuestion();
    const other = JSON.stringify({ title: "Willow Lane Library" });
    localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, other);
    await user.click(within(question).getByRole("button", { name: "Leave" }));
    await waitFor(() => expect(opened()).toEqual(["/create/completed"]));
    expect(storedDraft().title).toBe("Willow Lane Library");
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
});
