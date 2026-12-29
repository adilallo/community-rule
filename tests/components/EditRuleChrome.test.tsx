import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { CREATE_FLOW_ANONYMOUS_KEY } from "../../app/(app)/create/utils/anonymousDraftStorage";
import {
  readLastPublishedRule,
  writeLastPublishedRule,
} from "../../lib/create/lastPublishedRule";
import { createFlowStateForEditingPublishedRule } from "../../lib/create/beginEditingPublishedRule";
import { updatePublishedRule } from "../../lib/create/api";
import {
  cleanup,
  renderWithProviders as render,
  screen,
  waitFor,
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
    updatePublishedRule: vi.fn(async () => ({
      ok: true as const,
      agreementChanged: false,
    })),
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

async function openTheEdit() {
  localStorage.setItem(
    CREATE_FLOW_ANONYMOUS_KEY,
    JSON.stringify({
      ...createFlowStateForEditingPublishedRule(rule),
      title: "Juniper Street Kitchen",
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

  it("Cancel goes back to the finished Rule, saves nothing and leaves no draft", async () => {
    const user = userEvent.setup();
    await openTheEdit();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(nav.push).toHaveBeenCalledWith("/create/completed");
    expect(updatePublishedRule).not.toHaveBeenCalled();
    expect(readLastPublishedRule()?.title).toBe("Juniper Street Food Share");
    await waitFor(() => expect(storedDraft()).toEqual({}));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("Save changes saves the edit and leaves no draft", async () => {
    const user = userEvent.setup();
    await openTheEdit();
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(nav.push).toHaveBeenCalledWith(
        "/create/completed?ruleId=rule-1&saved=1",
      ),
    );
    expect(updatePublishedRule).toHaveBeenCalledWith(
      "rule-1",
      expect.objectContaining({ title: "Juniper Street Kitchen" }),
    );
    await waitFor(() => expect(storedDraft()).toEqual({}));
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
