import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { useCreateFlow } from "../../app/(app)/create/context/CreateFlowContext";
import { useEditFinishedRule } from "../../app/(app)/create/hooks/useEditFinishedRule";
import type { CreateFlowState } from "../../app/(app)/create/types";
import {
  CREATE_FLOW_ANONYMOUS_KEY,
  CREATE_FLOW_ANONYMOUS_REV_KEY,
  setTransferPendingFlag,
} from "../../app/(app)/create/utils/anonymousDraftStorage";
import { CORE_VALUE_DETAILS_STORAGE_KEY } from "../../app/(app)/create/utils/coreValueDetailsLocalStorage";
import { useAsyncConfirm } from "../../app/hooks/useAsyncConfirm";
import {
  addRuleStakeholder,
  deleteServerDraft,
  fetchAuthSession,
  loadPublishedRuleDetail,
  loadServerDraft,
  publishRule,
  updatePublishedRule,
  type PublishedRuleDetailForClient,
} from "../../lib/create/api";
import { createFlowStateForEditingPublishedRule } from "../../lib/create/beginEditingPublishedRule";
import { draftStorage } from "../../lib/create/draftAccount";
import {
  readLastPublishedRule,
  writeLastPublishedRule,
} from "../../lib/create/lastPublishedRule";
import messages from "../../messages/en/index";
import { keepWordsOf, ownersOfKeptWords } from "../utils/keptWords";
import {
  act,
  dispatchBeforeUnload,
  forgetStoredDraft,
  renderWithProviders,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";

const nav = vi.hoisted(() => ({
  pathname: "",
  search: "",
  router: {
    push: vi.fn(),
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  },
}));
const readStagedLogo = vi.hoisted(() => vi.fn());
const uploadLogo = vi.hoisted(() => vi.fn());

vi.mock("next/navigation", () => ({
  useRouter: () => nav.router,
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(nav.search),
}));

vi.mock("../../lib/create/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/api")>()),
  addRuleStakeholder: vi.fn(async () => ({ ok: true })),
  fetchAuthSession: vi.fn(),
  fetchRuleStakeholders: vi.fn(async () => []),
  loadPublishedRuleDetail: vi.fn(),
  loadServerDraft: vi.fn(),
  publishRule: vi.fn(),
  updatePublishedRule: vi.fn(),
  deleteServerDraft: vi.fn(async () => true),
}));

vi.mock("../../lib/create/pendingCommunityAvatarUpload", () => ({
  readPendingCommunityAvatarFile: readStagedLogo,
  clearPendingCommunityAvatarFile: vi.fn(async () => {}),
}));

vi.mock("../../lib/create/uploadToServer", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/uploadToServer")>()),
  uploadCreateFlowFile: uploadLogo,
}));

const RULE = {
  id: "rule-1",
  title: "Juniper Street Food Share",
  summary: "We share what we have.",
  document: {
    coreValues: [
      { chipId: "ecology", label: "Ecology", meaning: "", signals: "" },
    ],
  },
};
const EDIT = createFlowStateForEditingPublishedRule(RULE);
const CHANGED: CreateFlowState = { ...EDIT, title: "Juniper Street Kitchen" };
const OTHER: CreateFlowState = {
  title: "River Repair Club",
  communityContext: "We mend bikes.",
  communityAvatarUrl: "/api/uploads/other-logo",
  communityAvatarFileName: "other-logo.png",
};

const UNREADABLE = '{"title":"River Rep';

const EDIT_PAGE = ["edit-rule", ""] as const;
const FINISHED_RULE_PAGES = [
  ["Edit your Rule", ...EDIT_PAGE],
  ["Invite your members", "confirm-stakeholders", "manageStakeholders=1"],
  ["a page of the edit", "core-values", "reviewReturn=edit-rule"],
  ["Add a description", "community-context", "reviewReturn=completed"],
] as const;

function goTo([step, search]: readonly [string, string]) {
  nav.pathname = `/create/${step}`;
  nav.search = search;
}

function Probe({ change }: { change: Partial<CreateFlowState> }) {
  const { state, updateState } = useCreateFlow();
  const { requestConfirm, confirmDialog } = useAsyncConfirm();
  const openRule = useEditFinishedRule(requestConfirm);
  return (
    <>
      <output>{JSON.stringify(state)}</output>
      <button type="button" onClick={() => updateState(change)}>
        change
      </button>
      {(["edit", "invite"] as const).map((purpose) => (
        <button
          key={purpose}
          type="button"
          onClick={() => void openRule(purpose)}
        >
          open to {purpose}
        </button>
      ))}
      {confirmDialog}
    </>
  );
}

async function openPage(change: Partial<CreateFlowState> = {}) {
  const page = () => (
    <CreateFlowLayoutClient>
      <Probe change={change} />
    </CreateFlowLayoutClient>
  );
  const view = renderWithProviders(page());
  await act(async () => {});
  return {
    ...view,
    /** The page after a navigation inside the site. */
    show: async () => {
      view.rerender(page());
      await act(async () => {});
    },
  };
}

const onScreen = (): CreateFlowState =>
  JSON.parse(document.querySelector("output")?.textContent ?? "{}");
const stored = (): CreateFlowState =>
  JSON.parse(draftStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY) ?? "{}");
/** Newer than any draft this tab has seen, as each write on the site is. */
let rev = Date.now();
function store(draft: CreateFlowState) {
  rev += 60_000;
  localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, JSON.stringify(draft));
  localStorage.setItem(CREATE_FLOW_ANONYMOUS_REV_KEY, String(rev));
}

/** The news that the browser sends to every tab but the one that wrote. */
const hearOfStorage = () =>
  act(async () => {
    window.dispatchEvent(
      new StorageEvent("storage", { key: CREATE_FLOW_ANONYMOUS_KEY }),
    );
  });
async function otherTabStores(draft: CreateFlowState) {
  localStorage.removeItem(CORE_VALUE_DETAILS_STORAGE_KEY);
  store(draft);
  await hearOfStorage();
}
async function otherTabEmpties() {
  localStorage.removeItem(CREATE_FLOW_ANONYMOUS_KEY);
  localStorage.removeItem(CREATE_FLOW_ANONYMOUS_REV_KEY);
  await hearOfStorage();
}

const press = (name: string) =>
  userEvent.click(screen.getByRole("button", { name }));
/** With changes, the next page takes the place of the entry that makes Back ask. */
const opened = () =>
  [...nav.router.push.mock.calls, ...nav.router.replace.mock.calls].map(
    ([href]) => href,
  );
const expectAtFinishedRule = () => {
  expect(nav.router.replace.mock.calls).toEqual([["/create/completed"]]);
  // A new entry would let Back land on the page that sends on again.
  expect(nav.router.push).not.toHaveBeenCalled();
};
const expectNotMoved = () => {
  expect(nav.router.replace).not.toHaveBeenCalled();
  expect(nav.router.push).not.toHaveBeenCalled();
};

describe("a finished Rule's page beside a draft of another tab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
    goTo(EDIT_PAGE);
    writeLastPublishedRule(RULE);
    readStagedLogo.mockResolvedValue(null);
    vi.mocked(fetchAuthSession).mockResolvedValue({ user: null });
    vi.mocked(loadPublishedRuleDetail).mockResolvedValue({
      ok: true,
      detail: { viewerIsOwner: true, rule: RULE },
    });
    vi.mocked(loadServerDraft).mockResolvedValue({ ok: true, draft: null });
    vi.mocked(updatePublishedRule).mockResolvedValue({ ok: true });
  });

  afterEach(() => {
    forgetStoredDraft();
    vi.unstubAllEnvs();
  });

  describe.each(FINISHED_RULE_PAGES)("%s", (_name, ...place) => {
    beforeEach(() => goTo(place));

    it("opened by its address keeps the draft and goes to the finished Rule", async () => {
      store(OTHER);
      keepWordsOf("rule-1", undefined);
      await openPage();
      expectAtFinishedRule();
      expect(stored()).toEqual(OTHER);
      expect(ownersOfKeptWords()).toEqual(["rule-1", "draft"]);
      expect(readLastPublishedRule()?.title).toBe(RULE.title);
    });

    it("goes to the finished Rule when the draft arrives and nothing is unsaved", async () => {
      store(EDIT);
      await openPage();
      expect(onScreen().title).toBe(RULE.title);
      expectNotMoved();
      await otherTabStores(OTHER);
      await waitFor(expectAtFinishedRule);
      expect(stored()).toEqual(OTHER);
    });
  });

  describe("after a yes to the question", () => {
    it.each([
      ["edit", EDIT_PAGE],
      ["invite", ["confirm-stakeholders", "manageStakeholders=1"]],
    ] as const)("the page to %s opens and stays", async (purpose, place) => {
      const copy = messages.draftQuestion[purpose];
      store(OTHER);
      goTo(["completed", ""]);
      const { show } = await openPage();
      await press(`open to ${purpose}`);
      await userEvent.click(
        within(
          await screen.findByRole("dialog", { name: copy.title }),
        ).getByRole("button", { name: copy.proceed }),
      );
      await waitFor(() =>
        expect(stored().editingPublishedRuleId).toBe("rule-1"),
      );
      goTo(place);
      await show();
      expect(nav.router.replace).not.toHaveBeenCalled();
      expect(onScreen().title).toBe(RULE.title);
      expect(stored().editingPublishedRuleId).toBe("rule-1");
      expect(stored()).not.toHaveProperty("communityAvatarUrl");
    });

    it("a page that still shows the old draft waits for the stored edit", async () => {
      store(OTHER);
      goTo(["completed", ""]);
      const { show } = await openPage();
      expect(onScreen().title).toBe(OTHER.title);
      store(EDIT);
      goTo(EDIT_PAGE);
      await show();
      expect(nav.router.replace).not.toHaveBeenCalled();
    });
  });

  describe("back from a login link", () => {
    beforeEach(() => {
      vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
      vi.mocked(fetchAuthSession).mockResolvedValue({
        user: { id: "u1", email: "maya@example.org" },
      });
    });

    it.each(FINISHED_RULE_PAGES)(
      "%s opens with the changes",
      async (_name, step, search) => {
        store(CHANGED);
        setTransferPendingFlag("link-1");
        goTo([step, `${search}${search ? "&" : ""}syncDraft=1`]);
        await openPage();
        await waitFor(() => expect(onScreen().title).toBe(CHANGED.title));
        expect(nav.router.replace).not.toHaveBeenCalledWith(
          "/create/completed",
        );
      },
    );

    it("a draft that arrives from the account is not mixed into the Rule", async () => {
      vi.mocked(loadServerDraft).mockResolvedValue({
        ok: true,
        draft: { ...OTHER, serverDraftRevision: "one" },
      });
      await openPage();
      await waitFor(() => expect(onScreen().title).toBe(RULE.title));
      expect(nav.router.replace).not.toHaveBeenCalled();
      for (const field of [
        "communityAvatarUrl",
        "communityAvatarFileName",
        "serverDraftRevision",
      ]) {
        expect(onScreen()).not.toHaveProperty(field);
        expect(stored()).not.toHaveProperty(field);
      }
      expect(deleteServerDraft).not.toHaveBeenCalled();
    });
  });

  describe("what counts as another draft", () => {
    it("a step without answers does not", async () => {
      store({ currentStep: "community-name" });
      await openPage();
      expect(onScreen().title).toBe(RULE.title);
      expectNotMoved();
    });

    it("the Rule's own words do not", async () => {
      store({ ...EDIT, editingPublishedRuleId: undefined });
      await openPage();
      expect(onScreen().title).toBe(RULE.title);
      expectNotMoved();
    });

    it.each<[string, object]>([
      ["cannot be read", { selectedCoreValueIds: 7 }],
      ["misses a part", { selectedCoreValueIds: undefined }],
      ["has a logo not uploaded yet", { communityAvatarFileName: "new.png" }],
    ])("the Rule's words do when the draft %s", async (_what, damage) => {
      const damaged = {
        ...EDIT,
        editingPublishedRuleId: undefined,
        ...damage,
      } as CreateFlowState;
      store(damaged);
      const before = stored();
      expect(before).toEqual(JSON.parse(JSON.stringify(damaged)));
      await openPage();
      expectAtFinishedRule();
      expect(stored()).toEqual(before);
    });
  });

  describe.each([
    ["a draft with exactly the Rule's words and no Rule of its own", true],
    ["no draft at all", false],
  ])("beside %s", (_what, hasDraft) => {
    type Rule = Pick<
      PublishedRuleDetailForClient,
      "id" | "title" | "summary"
    > & { document: Record<string, unknown> };
    const NOT_DESCRIBED: Rule = { ...RULE, summary: null };
    const storeWordsOf = (rule: Rule) => {
      if (!hasDraft) return;
      store({
        ...createFlowStateForEditingPublishedRule(rule),
        editingPublishedRuleId: undefined,
      });
    };

    it.each<[string, Rule, Partial<CreateFlowState>, string]>([
      ["Edit your Rule", RULE, { title: CHANGED.title }, "Save changes"],
      ["a page of the edit", RULE, { title: CHANGED.title }, "Save changes"],
      [
        "Add a description",
        NOT_DESCRIBED,
        { communityContext: "We cook together." },
        "Confirm description",
      ],
    ])(
      "%s saves that Rule and no second one",
      async (name, rule, change, save) => {
        const [, ...place] = FINISHED_RULE_PAGES.find(
          ([page]) => page === name,
        )!;
        writeLastPublishedRule(rule);
        vi.mocked(loadPublishedRuleDetail).mockResolvedValue({
          ok: true,
          detail: { viewerIsOwner: true, rule },
        });
        storeWordsOf(rule);
        goTo(place);
        const { show } = await openPage(change);
        expect(onScreen().title).toBe(RULE.title);
        await press("change");
        if (name === "a page of the edit") {
          goTo(EDIT_PAGE);
          await show();
        }
        expect(nav.router.replace).not.toHaveBeenCalled();
        await waitFor(() =>
          expect(screen.getByRole("button", { name: save })).toBeEnabled(),
        );
        await press(save);
        await waitFor(() =>
          expect(opened()).toEqual(["/create/completed?ruleId=rule-1&saved=1"]),
        );
        expect(updatePublishedRule).toHaveBeenCalledExactlyOnceWith(
          "rule-1",
          expect.objectContaining({
            title: change.title ?? RULE.title,
            summary: change.communityContext ?? RULE.summary,
          }),
        );
        expect(publishRule).not.toHaveBeenCalled();
      },
    );

    it("Invite your members invites to that Rule", async () => {
      vi.mocked(fetchAuthSession).mockResolvedValue({
        user: { id: "user-1", email: "maya@example.org" },
      });
      storeWordsOf(RULE);
      goTo(["confirm-stakeholders", "manageStakeholders=1"]);
      await openPage({ stakeholderEmails: ["rosa@example.org"] });
      await press("change");
      expectNotMoved();
      await press("Send invitations");
      await waitFor(() =>
        expect(addRuleStakeholder).toHaveBeenCalledExactlyOnceWith(
          "rule-1",
          "rosa@example.org",
          "",
        ),
      );
      expect(publishRule).not.toHaveBeenCalled();
    });
  });

  it("Add a description opens the Rule when the account's draft could not be loaded", async () => {
    vi.stubEnv("NEXT_PUBLIC_ENABLE_BACKEND_SYNC", "true");
    vi.mocked(fetchAuthSession).mockResolvedValue({
      user: { id: "user-1", email: "maya@example.org" },
    });
    vi.mocked(loadServerDraft).mockResolvedValue({ ok: false });
    writeLastPublishedRule({ ...RULE, summary: null });
    goTo(["community-context", "reviewReturn=completed"]);
    await openPage({ communityContext: "We cook together." });
    expect(onScreen().editingPublishedRuleId).toBe("rule-1");
    await press("change");
    expect(onScreen().communityContext).toBe("We cook together.");
    expectNotMoved();
    const { loadFailedRetry, loadFailedTitle } = messages.create.draftHydration;
    expect(screen.getByText(loadFailedTitle)).toBeInTheDocument();
    await press(loadFailedRetry);
    expect(screen.queryByText(loadFailedTitle)).not.toBeInTheDocument();
    expect(onScreen().communityContext).toBe("We cook together.");
  });

  it.each(FINISHED_RULE_PAGES)(
    "%s writes nothing over an entry that no page can read",
    async (_name, step, search) => {
      localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, UNREADABLE);
      goTo([step, search]);
      await openPage();
      expectAtFinishedRule();
      expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBe(UNREADABLE);
    },
  );

  it("deletes nothing when this tab has no finished Rule", async () => {
    sessionStorage.clear();
    store(OTHER);
    await openPage();
    expect(stored()).toMatchObject(OTHER);
    expect(onScreen().title).toBe(OTHER.title);
  });

  describe("with changes that are not saved", () => {
    const openChanged = async (change?: Partial<CreateFlowState>) => {
      store(CHANGED);
      const page = await openPage(change);
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Save changes" }),
        ).toBeEnabled(),
      );
      return page;
    };

    it("stays, writes nothing over the other draft, and asks before it closes", async () => {
      await openChanged({ communityContext: "We cook together." });
      await otherTabStores(OTHER);
      expect(onScreen().title).toBe(CHANGED.title);
      await press("change");
      expect(onScreen().communityContext).toBe("We cook together.");
      expect(stored()).toEqual(OTHER);
      expect(dispatchBeforeUnload()).toBe(true);
      expectNotMoved();
    });

    it("writes nothing over a draft it has not heard of", async () => {
      await openChanged({ communityContext: "We cook together." });
      store(OTHER);
      await press("change");
      expect(onScreen()).toMatchObject({
        title: CHANGED.title,
        communityContext: "We cook together.",
      });
      expect(stored()).toEqual(OTHER);
      expectNotMoved();
    });

    it("writes nothing over an entry that no page can read", async () => {
      await openChanged({ communityContext: "We cook together." });
      localStorage.setItem(CREATE_FLOW_ANONYMOUS_KEY, UNREADABLE);
      await hearOfStorage();
      await press("change");
      expect(onScreen().title).toBe(CHANGED.title);
      expect(localStorage.getItem(CREATE_FLOW_ANONYMOUS_KEY)).toBe(UNREADABLE);
      expect(dispatchBeforeUnload()).toBe(true);
    });

    it("stays for words kept on this Rule's closed cards", async () => {
      store(EDIT);
      keepWordsOf("rule-1");
      await openPage();
      await otherTabStores(OTHER);
      expect(onScreen().title).toBe(RULE.title);
      expect(ownersOfKeptWords()).toEqual(["rule-1"]);
      expect(stored()).toEqual(OTHER);
      expectNotMoved();
    });

    it("Save changes saves the Rule and leaves the other draft with its logo", async () => {
      await openChanged();
      await otherTabStores(OTHER);
      readStagedLogo.mockResolvedValue(new File(["x"], "other-logo.png"));
      await press("Save changes");
      await waitFor(() =>
        expect(opened()).toEqual(["/create/completed?ruleId=rule-1&saved=1"]),
      );
      expect(updatePublishedRule).toHaveBeenCalledExactlyOnceWith(
        "rule-1",
        expect.objectContaining({ title: CHANGED.title }),
      );
      expect(
        JSON.stringify(vi.mocked(updatePublishedRule).mock.calls),
      ).not.toContain("logo");
      expect(uploadLogo).not.toHaveBeenCalled();
      expect(stored()).toEqual(OTHER);
    });

    it("a draft that arrives during the save is left alone", async () => {
      let answer = () => {};
      vi.mocked(updatePublishedRule).mockReturnValue(
        new Promise((resolve) => {
          answer = () => resolve({ ok: true });
        }),
      );
      await openChanged();
      await press("Save changes");
      await waitFor(() => expect(updatePublishedRule).toHaveBeenCalledOnce());
      await otherTabStores(OTHER);
      expect(onScreen().title).toBe(CHANGED.title);
      await act(async () => answer());
      await waitFor(() =>
        expect(opened()).toEqual(["/create/completed?ruleId=rule-1&saved=1"]),
      );
      expect(stored()).toEqual(OTHER);
    });

    describe("the logo", () => {
      const pressLogo = () =>
        userEvent.click(
          within(screen.getByRole("banner")).getByRole("link", {
            name: "CommunityRule",
          }),
        );
      const answer = async (title: string, name: string) => {
        const dialog = await screen.findByRole("dialog", { name: title });
        await userEvent.click(within(dialog).getByRole("button", { name }));
      };

      it.each([
        [
          "Invite your members",
          { inviteMessage: "See you on Sunday." },
          "Leave without sending?",
          "Stay here",
          "Leave without sending",
        ],
        [
          "a page of the edit",
          { title: CHANGED.title },
          "Leave without saving?",
          "Keep editing",
          "Leave",
        ],
        [
          "Add a description",
          { communityContext: "We cook together." },
          "Leave without saving?",
          "Keep editing",
          "Leave",
        ],
      ])(
        "on %s asks, since the browser does not keep them",
        async (name, change, title, stay, leave) => {
          const [, ...place] = FINISHED_RULE_PAGES.find(
            ([page]) => page === name,
          )!;
          goTo(place);
          store(EDIT);
          keepWordsOf("rule-2");
          await openPage(change);
          await press("change");
          await otherTabStores(OTHER);
          expect(onScreen()).toMatchObject(change);

          await pressLogo();
          await answer(title, stay);
          expect(onScreen()).toMatchObject(change);
          expectNotMoved();

          await pressLogo();
          await answer(title, leave);
          await waitFor(() => expect(opened()).toEqual(["/"]));
          expect(stored()).toEqual(OTHER);
          expect(ownersOfKeptWords()).toEqual(["rule-2"]);
        },
      );
    });

    it("Cancel and Leave drop the changes only", async () => {
      await openChanged();
      await otherTabStores(OTHER);
      await press("Cancel");
      await userEvent.click(
        within(
          await screen.findByRole("dialog", { name: "Leave without saving?" }),
        ).getByRole("button", { name: "Leave" }),
      );
      await waitFor(() => expect(opened()).toEqual(["/create/completed"]));
      expect(stored()).toEqual(OTHER);
    });
  });

  describe("when another tab takes the draft away", () => {
    it("the page's own small changes do not store it again", async () => {
      store(EDIT);
      await openPage({ currentStep: "core-values" });
      await otherTabEmpties();
      await press("change");
      expect(stored()).toEqual({});
      expect(onScreen().title).toBe(RULE.title);

      await otherTabStores(OTHER);
      await waitFor(expectAtFinishedRule);
      expect(stored()).toEqual(OTHER);
    });

    it("a changed answer is stored", async () => {
      store(EDIT);
      await openPage({ title: CHANGED.title });
      await otherTabEmpties();
      await press("change");
      expect(stored().title).toBe(CHANGED.title);
    });
  });
});
