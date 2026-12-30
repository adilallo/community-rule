import { useState, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import CreateFlowLayoutClient from "../../app/(app)/create/CreateFlowLayoutClient";
import { CreateFlowTextFieldScreen } from "../../app/(app)/create/screens/text/CreateFlowTextFieldScreen";
import { CommunityUploadScreen } from "../../app/(app)/create/screens/upload/CommunityUploadScreen";
import {
  draftSavedMessage,
  saveLinkSentMessage,
} from "../../lib/create/exitMessages";
import { uploadCreateFlowFile } from "../../lib/create/uploadToServer";
import messages from "../../messages/en/index";
import {
  act,
  renderWithProviders,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";
import {
  draftStorage,
  ownCopy,
  rememberLastAccount,
} from "../../lib/create/draftAccount";

const router = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  prefetch: vi.fn(),
  back: vi.fn(),
}));
const nav = vi.hoisted(() => ({ path: "/create/community-name", query: "" }));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => nav.path,
  useSearchParams: () => new URLSearchParams(nav.query),
}));

vi.mock("../../lib/create/uploadToServer", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../lib/create/uploadToServer")>()),
  uploadCreateFlowFile: vi.fn(),
}));

const copy = messages.create.topNav;
const login = messages.pages.login;
const DRAFT_KEY = "create-flow-anonymous";
const PENDING_KEY = "create-flow-transfer-pending";
const EMAIL = "ana@example.org";
const ANA = { id: "u1", email: EMAIL };
const SAVED_AT = "2026-01-01T00:00:00.000Z";
const DRAFT = { title: "Oak Street Garden" };
/** Without the last key it is an edit from before, and the Rule is read first. */
const FINISHED_RULE = {
  ...DRAFT,
  editingPublishedRuleId: "rule-1",
  cardsKeepingStoredWords: {},
};
/** What opening the kinds step stores before anyone presses a chip. */
const UNTOUCHED = {
  currentStep: "community-structure",
  communityStructureChipSnapshots: {
    organizationTypes: [
      { id: "1", label: "Worker cooperative", state: "unselected" },
    ],
  },
};

let sessionUser: typeof ANA | null;
let sendLink: () => Response | Promise<Response>;
let viewerIsOwner: boolean;
let ruleOnServer: Record<string, unknown>;
let patchRule: () => Response | Promise<Response>;
let saveDraft: () => Response | Promise<Response>;

const calls = (path: string, method?: string) =>
  vi
    .mocked(fetch)
    .mock.calls.filter(
      ([url, init]) =>
        String(url).includes(path) &&
        (method === undefined || init?.method === method),
    )
    .map(([, init]) => JSON.parse(String(init?.body ?? "{}")));
const linksAsked = () => calls("magic-link");

const storedDraft = () =>
  JSON.parse(draftStorage.getItem(DRAFT_KEY) ?? "{}") as Record<
    string,
    unknown
  >;

beforeEach(() => {
  vi.clearAllMocks();
  nav.path = "/create/community-name";
  nav.query = "";
  sessionUser = null;
  sendLink = () => Response.json({ ok: true });
  viewerIsOwner = true;
  ruleOnServer = { ...DRAFT, document: {} };
  patchRule = () => Response.json({ rule: { id: "rule-1" } });
  saveDraft = () =>
    Response.json({ draft: { payload: {}, updatedAt: SAVED_AT } });
  localStorage.clear();
  sessionStorage.clear();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, init?: RequestInit) => {
      if (input.includes("session"))
        return Response.json({ user: sessionUser });
      if (input.includes("magic-link")) return sendLink();
      if (input.includes("/api/rules/")) {
        if (init?.method !== "PATCH") {
          const rule = { id: "rule-1", ...ruleOnServer };
          return Response.json({ rule, viewerIsOwner });
        }
        const answer = await patchRule();
        if (answer.ok) ruleOnServer = JSON.parse(String(init.body));
        return answer;
      }
      if (input.includes("/api/drafts/me")) {
        return init?.method === "PUT"
          ? saveDraft()
          : Response.json({ draft: null });
      }
      return Response.json({});
    }),
  );
});

function openStep(
  draft: Record<string, unknown> | null = DRAFT,
  beside?: ReactNode,
) {
  if (draft) localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  const user = userEvent.setup();
  renderWithProviders(
    <CreateFlowLayoutClient>
      <CreateFlowTextFieldScreen
        messageNamespace="create.community.communityName"
        stateField="title"
        maxLength={48}
      />
      {beside}
    </CreateFlowLayoutClient>,
  );
  return user;
}

/** Stands for any create dialog: its words are in the page's memory only. */
function DialogButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(!open)}>
        Open an agreement
      </button>
      {open ? (
        <div role="dialog" aria-modal="true" aria-label="An agreement">
          <input aria-label="Agreement" />
        </div>
      ) : null}
    </>
  );
}

/** The picture step, with a way off it while its upload runs. */
function LeavableUpload() {
  const [here, setHere] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setHere(false)}>
        Next step
      </button>
      {here ? <CommunityUploadScreen /> : null}
    </>
  );
}

const saveButton = () =>
  screen.findByRole("button", { name: copy.saveAndExit });

async function openDialog() {
  const user = openStep();
  const button = await saveButton();
  await user.click(button);
  const dialog = await screen.findByRole("dialog", {
    name: login.saveProgressTitle,
  });
  return { user, dialog, button };
}

describe("the way out before anything is written", () => {
  it.each([
    ["nothing", null],
    ["only what the page writes itself", UNTOUCHED],
  ])("reads Exit and leaves at once with %s", async (_what, draft) => {
    const user = openStep(draft);
    await user.click(await screen.findByRole("button", { name: copy.exit }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("turns into Save and exit with the first answer, and back when it is taken away", async () => {
    const user = openStep(null);
    await screen.findByRole("button", { name: copy.exit });
    await user.type(await screen.findByRole("textbox"), "Oak");
    expect(await saveButton()).toBeInTheDocument();
    await user.clear(screen.getByRole("textbox"));
    expect(
      await screen.findByRole("button", { name: copy.exit }),
    ).toBeInTheDocument();
  });

  it("leaves a template opened on its own to Back, and keeps the draft this browser holds", async () => {
    nav.path = "/create/review-template/mutual-aid";
    const user = openStep();
    await user.click(await screen.findByRole("button", { name: "Back" }));
    expect(router.push).toHaveBeenCalledWith("/");
    for (const name of [copy.exit, copy.saveAndExit]) {
      expect(screen.queryByRole("button", { name })).not.toBeInTheDocument();
    }
    expect(storedDraft().title).toBe(DRAFT.title);
  });
});

describe("Save and exit for a guest without an email", () => {
  it("offers a link, and a way out that keeps the draft in the browser", async () => {
    const { user, dialog } = await openDialog();
    await user.click(
      within(dialog).getAllByRole("button", {
        name: login.leaveWithoutEmail,
      })[0],
    );
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith("/");
    expect(storedDraft().title).toBe(DRAFT.title);
    expect(linksAsked()).toHaveLength(0);
    expect(saveLinkSentMessage.take()).toBeNull();
    expect(draftSavedMessage.take()).toBeNull();
  });

  it("goes nowhere and gives focus back when it is closed with Escape", async () => {
    const { user, button } = await openDialog();
    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(router.push).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(button);
  });

  it("leaves when it is closed after the link is sent, and asks for the address only once", async () => {
    const { user, dialog, button } = await openDialog();
    await user.type(within(dialog).getByRole("textbox"), EMAIL);
    await user.click(
      within(dialog).getByRole("button", { name: login.sendMagicLink }),
    );
    await waitFor(() => expect(linksAsked()).toHaveLength(1));
    expect(linksAsked()[0]).toMatchObject({
      email: EMAIL,
      draft: { ...DRAFT, communitySaveEmail: EMAIL },
    });
    await waitFor(() => expect(storedDraft().communitySaveEmail).toBe(EMAIL));
    await screen.findByRole("dialog", { name: login.successTitle });
    const [closeX] = screen.getAllByRole("button", {
      name: messages.controlsChrome.closeDialog,
    });
    await user.click(closeX);
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));

    router.push.mockClear();
    await user.click(button);
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("keeps no address after a failed send, and saves to the one that got the link", async () => {
    sendLink = () =>
      Response.json(
        { error: { code: "mail_failed", message: "Could not send email" } },
        { status: 502 },
      );
    const { user, dialog } = await openDialog();
    const field = within(dialog).getByRole("textbox");
    const send = { name: login.sendMagicLink };
    await user.type(field, "wrong@example.org");
    await user.click(within(dialog).getByRole("button", send));
    await within(dialog).findByText(login.errors.sendFailed);
    expect(storedDraft().communitySaveEmail).toBeUndefined();

    sendLink = () => Response.json({ ok: true });
    await user.clear(field);
    await user.type(field, EMAIL);
    await user.click(within(dialog).getByRole("button", send));
    await waitFor(() => expect(storedDraft().communitySaveEmail).toBe(EMAIL));
    expect(linksAsked().at(-1)).toMatchObject({
      email: EMAIL,
      draft: { ...DRAFT, communitySaveEmail: EMAIL },
    });
  });

  it("goes Home when the sent message is closed", async () => {
    const { user, dialog } = await openDialog();
    await user.type(within(dialog).getByRole("textbox"), EMAIL);
    await user.click(
      within(dialog).getByRole("button", { name: login.sendMagicLink }),
    );
    await screen.findByRole("dialog", { name: login.successTitle });
    await user.keyboard("{Escape}");
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
  });
});

describe("Save and exit for a guest who gave an email", () => {
  const withEmail = { ...DRAFT, communitySaveEmail: EMAIL };

  beforeEach(() => localStorage.setItem(PENDING_KEY, "save-1"));

  it("sends the newest answers there without asking, and Home names the address", async () => {
    const user = openStep(withEmail);
    await screen.findByDisplayValue(DRAFT.title);
    await user.type(screen.getByRole("textbox"), " North");
    await user.click(await saveButton());
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const [asked] = linksAsked();
    expect(asked).toMatchObject({
      email: EMAIL,
      draft: { title: "Oak Street Garden North", communitySaveEmail: EMAIL },
    });
    const next = new URL(asked.next, "https://x.test");
    expect(next.pathname).toBe("/create/community-name");
    expect(next.searchParams.get("syncDraft")).toBe("1");
    expect(localStorage.getItem(PENDING_KEY)).toBe(
      next.searchParams.get("draftSave"),
    );
    expect(saveLinkSentMessage.take()).toBe(EMAIL);
    expect(storedDraft().title).toBe("Oak Street Garden North");
  });

  it("asks for one link however often it is pressed", async () => {
    let answer = (_response: Response) => {};
    sendLink = () => new Promise((resolve) => (answer = resolve));
    const user = openStep(withEmail);
    const button = await saveButton();
    await user.click(button);
    await user.click(button);
    await waitFor(() => expect(linksAsked()).toHaveLength(1));
    await act(async () => answer(Response.json({ ok: true })));
    expect(router.push).toHaveBeenCalledTimes(1);
    expect(linksAsked()).toHaveLength(1);
  });

  it("counts a link asked for moments ago as sent", async () => {
    sendLink = () =>
      Response.json(
        {
          error: { code: "rate_limited", message: "Too many requests" },
          details: { retryAfterMs: 20_000 },
        },
        { status: 429 },
      );
    const user = openStep(withEmail);
    await user.click(await saveButton());
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
    expect(saveLinkSentMessage.take()).toBe(EMAIL);
    expect(localStorage.getItem(PENDING_KEY)).toBe("save-1");
  });

  it("stays on the step and says so when the link cannot be sent", async () => {
    sendLink = () =>
      Response.json(
        { error: { code: "internal_error", message: "ECONNREFUSED" } },
        { status: 500 },
      );
    const user = openStep(withEmail);
    await user.click(await saveButton());
    expect(
      await screen.findByText(
        messages.create.community.communitySave.sendError,
      ),
    ).toBeVisible();
    expect(screen.queryByText(/ECONNREFUSED/)).not.toBeInTheDocument();
    expect(router.push).not.toHaveBeenCalled();
    expect(saveLinkSentMessage.take()).toBeNull();
    expect(await saveButton()).toBeEnabled();
  });

  it("asks for the address when one was typed but no link was sent", async () => {
    localStorage.removeItem(PENDING_KEY);
    const user = openStep(withEmail);
    await user.click(await saveButton());
    expect(
      await screen.findByRole("dialog", { name: login.saveProgressTitle }),
    ).toBeVisible();
    expect(linksAsked()).toHaveLength(0);
  });
});

describe("Save and exit with an account's draft after its login has ended", () => {
  const OTHER = "ben@example.org";
  const pending = PENDING_KEY + ownCopy(ANA.id);
  const openAnasDraft = (draft: Record<string, unknown> = DRAFT) => {
    rememberLastAccount(ANA);
    localStorage.setItem(DRAFT_KEY + ownCopy(ANA.id), JSON.stringify(draft));
    return openStep(null);
  };
  const askFor = async (address: string) => {
    const user = openAnasDraft();
    await screen.findByDisplayValue(DRAFT.title);
    await user.click(await saveButton());
    const dialog = await screen.findByRole("dialog", {
      name: login.saveProgressTitle,
    });
    await user.type(within(dialog).getByRole("textbox"), address);
    await user.click(
      within(dialog).getByRole("button", { name: login.sendMagicLink }),
    );
    await screen.findByRole("dialog", { name: login.successTitle });
  };
  const shownAccount = () => {
    const [, init] = vi
      .mocked(fetch)
      .mock.calls.find(([url]) => String(url).includes("magic-link"))!;
    return new Headers(init?.headers).get("X-Shown-Account");
  };

  it("sends it to the account's own address", async () => {
    await askFor(EMAIL);
    expect(shownAccount()).toBe(ANA.id);
    await waitFor(() => expect(storedDraft().communitySaveEmail).toBe(EMAIL));
    expect(localStorage.getItem(pending)).not.toBeNull();
  });

  it("stays as it is after a login link to another address", async () => {
    await askFor(OTHER);
    expect(shownAccount()).toBe(ANA.id);
    expect(storedDraft()).toMatchObject(DRAFT);
    expect(storedDraft().communitySaveEmail).toBeUndefined();
    expect(localStorage.getItem(pending)).toBeNull();
  });

  it("asks for the address when the draft names another one", async () => {
    localStorage.setItem(pending, "save-1");
    const user = openAnasDraft({ ...DRAFT, communitySaveEmail: OTHER });
    await screen.findByDisplayValue(DRAFT.title);
    await user.click(await saveButton());
    expect(
      await screen.findByRole("dialog", { name: login.saveProgressTitle }),
    ).toBeVisible();
    expect(linksAsked()).toHaveLength(0);
    expect(localStorage.getItem(pending)).toBe("save-1");
  });
});

describe("Save and exit for a guest's finished Rule", () => {
  it("saves the Rule while this browser may still change it", async () => {
    const user = openStep(FINISHED_RULE);
    await user.click(await saveButton());
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
    expect(calls("/api/rules/rule-1", "PATCH")).toHaveLength(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each([
    ["the check says so", false, 0],
    ["only the save says so", true, 1],
  ])("offers a link when it may not and %s", async (_name, isTheirs, sent) => {
    viewerIsOwner = isTheirs;
    patchRule = () =>
      Response.json({ error: { code: "forbidden" } }, { status: 403 });
    const user = openStep(FINISHED_RULE);
    await user.click(await saveButton());
    expect(
      await screen.findByRole("dialog", { name: login.saveProgressTitle }),
    ).toBeVisible();
    expect(calls("/api/rules/rule-1", "PATCH")).toHaveLength(sent);
    expect(storedDraft().title).toBe(DRAFT.title);
  });
});

describe("Save and exit for someone logged in", () => {
  beforeEach(() => {
    sessionUser = ANA;
  });

  it.each(["", "reviewReturn=review"])(
    "saves the draft to the account and opens Profile, which says so (%s)",
    async (query) => {
      nav.query = query;
      const user = openStep();
      await user.click(await saveButton());
      await waitFor(() => expect(router.push).toHaveBeenCalledWith("/profile"));
      expect(calls("/api/drafts/me", "PUT")).toHaveLength(1);
      expect(router.push).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(draftSavedMessage.take()).not.toBeNull();
    },
  );

  it("says Save and exit for the stored draft before the session answers", async () => {
    const respond = vi.mocked(fetch).getMockImplementation()!;
    vi.mocked(fetch).mockImplementation(async (input, init) =>
      String(input).includes("session")
        ? new Promise<Response>(() => {})
        : respond(input, init),
    );
    openStep();
    expect(await saveButton()).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: copy.exit }),
    ).not.toBeInTheDocument();
  });

  it("waits for the session when it is pressed before that answers", async () => {
    let answer = () => {};
    const respond = vi.mocked(fetch).getMockImplementation()!;
    vi.mocked(fetch).mockImplementation(async (input, init) => {
      if (!String(input).includes("session")) return respond(input, init);
      await new Promise<void>((resolve) => (answer = resolve));
      return respond(input, init);
    });
    const user = openStep();
    await user.click(
      await screen.findByRole("button", {
        name: new RegExp(`^(${copy.exit}|${copy.saveAndExit})$`),
      }),
    );
    expect(router.push).not.toHaveBeenCalled();
    await act(async () => answer());
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/profile"));
    expect(calls("/api/drafts/me", "PUT")).toHaveLength(1);
  });

  describe("when the account holds another draft", () => {
    const words = messages.draftQuestion.saveAndExit;
    const saves = () =>
      calls("/api/drafts/me", "PUT").map(({ payload }) => payload);
    const question = () => screen.findByRole("dialog", { name: words.title });
    const press = async (user: ReturnType<typeof openStep>, name: string) =>
      user.click(within(await question()).getByRole("button", { name }));
    let accountSave: string;

    beforeEach(() => {
      accountSave = "2026-01-02T00:00:00.000Z";
      saveDraft = () =>
        saves().at(-1).serverDraftRevision === accountSave
          ? Response.json({ draft: { payload: {}, updatedAt: SAVED_AT } })
          : Response.json(
              {
                error: { code: "conflict", message: "Another draft" },
                details: { anotherDraft: accountSave },
              },
              { status: 409 },
            );
    });

    it.each([
      ["Keep the saved draft", (user) => press(user, words.keep)],
      ["Close", (user) => press(user, "Close")],
      ["Escape", (user) => user.keyboard("{Escape}")],
    ] as [string, (_user: ReturnType<typeof openStep>) => Promise<void>][])(
      "leaves both drafts where they are on %s, and asks again next time",
      async (_name, close) => {
        const user = openStep({ ...DRAFT, serverDraftRevision: "older" });
        const button = await saveButton();
        await user.click(button);
        expect(await question()).toHaveTextContent(words.description);
        await close(user);

        await waitFor(() =>
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
        );
        expect(button).toHaveFocus();
        expect(router.push).not.toHaveBeenCalled();
        expect(saves()).toHaveLength(1);
        expect(storedDraft()).toMatchObject({
          ...DRAFT,
          serverDraftRevision: "older",
        });

        await user.click(button);
        expect(await question()).toBeInTheDocument();
      },
    );

    it("saves over it and opens Profile on Save this draft", async () => {
      const user = openStep();
      await user.click(await saveButton());
      await press(user, words.proceed);

      await waitFor(() => expect(router.push).toHaveBeenCalledWith("/profile"));
      expect(saves()).toHaveLength(2);
      expect(saves()[1]).toMatchObject({
        ...DRAFT,
        serverDraftRevision: accountSave,
      });
      expect(storedDraft()).toEqual({});
    });

    it("asks again when that draft was saved once more while the question was open", async () => {
      const user = openStep();
      await user.click(await saveButton());
      await question();
      accountSave = "2026-01-03T00:00:00.000Z";
      await press(user, words.proceed);
      await waitFor(() => expect(saves()).toHaveLength(2));
      expect(router.push).not.toHaveBeenCalled();

      await press(user, words.proceed);
      await waitFor(() => expect(router.push).toHaveBeenCalledWith("/profile"));
      expect(saves().at(-1).serverDraftRevision).toBe(accountSave);
    });
  });
});

describe("what is written while Save and exit is still saving", () => {
  const ok = saveAnswer({ draft: { payload: {}, updatedAt: SAVED_AT } });
  const failed = saveAnswer({ error: { code: "internal_error" } }, 500);
  const saveFailed = messages.create.topNav.draftSaveBannerDescription;

  function saveAnswer(body: unknown, status = 200) {
    return () => Response.json(body, { status });
  }

  /** Holds each request until it is answered by hand. */
  function hold() {
    const waiting: ((_response: Response) => void)[] = [];
    return {
      request: () => new Promise<Response>((resolve) => waiting.push(resolve)),
      waiting,
      answer: (response: Response) =>
        act(async () => waiting.shift()!(response)),
    };
  }

  const drafts = () =>
    calls("/api/drafts/me", "PUT").map(({ payload }) => payload);
  const type = (user: ReturnType<typeof openStep>, words: string) =>
    user.type(screen.getByRole("textbox", { name: /name/i }), words);

  describe("for someone logged in", () => {
    beforeEach(() => {
      sessionUser = ANA;
    });

    it("saves those words too before it leaves", async () => {
      const saves = hold();
      saveDraft = saves.request;
      const user = openStep();
      await user.click(await saveButton());
      await waitFor(() => expect(saves.waiting).toHaveLength(1));
      await type(user, " North");
      await saves.answer(ok());

      await waitFor(() => expect(drafts()).toHaveLength(2));
      expect(router.push).not.toHaveBeenCalled();
      expect(storedDraft().title).toBe("Oak Street Garden North");
      await type(user, " Lot");
      await saves.answer(ok());

      await waitFor(() => expect(drafts()).toHaveLength(3));
      await saves.answer(ok());
      await waitFor(() => expect(router.push).toHaveBeenCalledWith("/profile"));
      expect(drafts().map(({ title }) => title)).toEqual([
        "Oak Street Garden",
        "Oak Street Garden North",
        "Oak Street Garden North Lot",
      ]);
      // The page never saw the first save, which is no other draft.
      expect(drafts()[1].serverDraftRevision).toBe(SAVED_AT);
      expect(router.push).toHaveBeenCalledTimes(1);
      expect(storedDraft()).toEqual({});
    });

    it("stays with every word when the second save fails, and can be pressed again", async () => {
      const saves = hold();
      saveDraft = saves.request;
      const user = openStep();
      await user.click(await saveButton());
      await waitFor(() => expect(saves.waiting).toHaveLength(1));
      await type(user, " North");
      await saves.answer(ok());
      await waitFor(() => expect(saves.waiting).toHaveLength(1));
      await saves.answer(failed());

      expect(await screen.findByText(saveFailed)).toBeVisible();
      expect(router.push).not.toHaveBeenCalled();
      // The account holds the first save, so the page knows which one that is.
      expect(storedDraft()).toMatchObject({
        title: "Oak Street Garden North",
        serverDraftRevision: SAVED_AT,
      });

      saveDraft = ok;
      await user.click(await saveButton());
      await waitFor(() => expect(router.push).toHaveBeenCalledWith("/profile"));
      expect(drafts().at(-1).title).toBe("Oak Street Garden North");
    });

    describe("once the login has ended", () => {
      const ended = saveAnswer({ error: { code: "unauthorized" } }, 401);

      it.each([
        ["a draft", DRAFT],
        [
          "changes to a finished Rule",
          { ...DRAFT, editingPublishedRuleId: "rule-1" },
        ],
      ])("asks for a login and takes %s along", async (_what, draft) => {
        saveDraft = ended;
        patchRule = ended;
        const user = openStep(draft);
        await user.click(await saveButton());

        const dialog = await screen.findByRole("dialog", { name: login.title });
        expect(screen.queryByText(saveFailed)).not.toBeInTheDocument();
        expect(router.push).not.toHaveBeenCalled();
        expect(storedDraft()).toMatchObject(draft);

        await user.type(
          within(dialog).getByRole("textbox", { name: login.emailLabel }),
          `${EMAIL}{Enter}`,
        );
        await waitFor(() => expect(linksAsked()).toHaveLength(1));
        expect(linksAsked()[0]).toMatchObject({
          next: expect.stringMatching(
            /^\/create\/community-name\?syncDraft=1&/,
          ),
          draft: expect.objectContaining(draft),
        });
      });

      it("takes changes to a finished Rule along while the account's draft is unread", async () => {
        patchRule = ended;
        localStorage.setItem("create-flow-account-draft-unread", ANA.id);
        const edited = { ...DRAFT, editingPublishedRuleId: "rule-1" };
        const user = openStep(edited);
        await user.click(await saveButton());

        const dialog = await screen.findByRole("dialog", { name: login.title });
        await user.type(
          within(dialog).getByRole("textbox", { name: login.emailLabel }),
          `${EMAIL}{Enter}`,
        );
        await waitFor(() => expect(linksAsked()).toHaveLength(1));
        expect(linksAsked()[0]).toMatchObject({
          next: expect.stringContaining("syncDraft=1"),
          draft: expect.objectContaining(edited),
        });
      });

      it("leaves the page's few answers in the browser while the account's draft is unread", async () => {
        vi.mocked(fetch).mockImplementation(async (input) =>
          String(input).includes("session")
            ? Response.json({ user: ANA })
            : String(input).includes("magic-link")
              ? Response.json({ ok: true })
              : ended(),
        );
        localStorage.setItem("create-flow-account-draft-unread", ANA.id);
        const user = openStep();

        const dialog = await screen.findByRole("dialog", { name: login.title });
        await user.type(
          within(dialog).getByRole("textbox", { name: login.emailLabel }),
          `${EMAIL}{Enter}`,
        );
        await waitFor(() => expect(linksAsked()).toHaveLength(1));
        expect(linksAsked()[0].next).toMatch(/^\/create\/community-name(\?|$)/);
        expect(linksAsked()[0].next).not.toContain("syncDraft");
        expect(linksAsked()[0].draft).toBeUndefined();
        expect(storedDraft()).toMatchObject(DRAFT);
      });
    });

    it("saves later changes to a finished Rule too", async () => {
      const saves = hold();
      patchRule = saves.request;
      const user = openStep(FINISHED_RULE);
      await user.click(await saveButton());
      await waitFor(() => expect(saves.waiting).toHaveLength(1));
      await type(user, " North");
      await saves.answer(Response.json({ rule: { id: "rule-1" } }));
      await waitFor(() => expect(saves.waiting).toHaveLength(1));
      expect(router.push).not.toHaveBeenCalled();
      await saves.answer(Response.json({ rule: { id: "rule-1" } }));

      await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
      expect(
        calls("/api/rules/rule-1", "PATCH").map(({ title }) => title),
      ).toEqual(["Oak Street Garden", "Oak Street Garden North"]);
    });

    it("stays when a dialog was opened, whose words are saved nowhere yet", async () => {
      const saves = hold();
      saveDraft = saves.request;
      const user = openStep(DRAFT, <DialogButton />);
      await user.click(await saveButton());
      await waitFor(() => expect(saves.waiting).toHaveLength(1));
      await user.click(
        screen.getByRole("button", { name: "Open an agreement" }),
      );
      await user.type(await screen.findByLabelText("Agreement"), "Quorum");
      await saves.answer(ok());

      await waitFor(() =>
        expect(storedDraft().serverDraftRevision).toBe(SAVED_AT),
      );
      expect(router.push).not.toHaveBeenCalled();
      expect(screen.getByLabelText("Agreement")).toHaveValue("Quorum");
      expect(storedDraft().title).toBe(DRAFT.title);

      await user.click(
        screen.getByRole("button", { name: "Open an agreement" }),
      );
      saveDraft = ok;
      await user.click(await saveButton());
      await waitFor(() => expect(router.push).toHaveBeenCalledWith("/profile"));
    });
  });

  it("keeps a guest's words in the browser while the link is on its way", async () => {
    localStorage.setItem(PENDING_KEY, "save-1");
    const sends = hold();
    sendLink = sends.request;
    const user = openStep({ ...DRAFT, communitySaveEmail: EMAIL });
    await user.click(await saveButton());
    await waitFor(() => expect(sends.waiting).toHaveLength(1));
    await type(user, " North");
    await sends.answer(Response.json({ ok: true }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
    expect(storedDraft().title).toBe("Oak Street Garden North");
  });

  describe("a picture on its way up", () => {
    const URL_OF_PICTURE = "/api/uploads/u-1";
    let finish: () => Promise<void>;
    let fail: () => Promise<void>;

    beforeEach(() => {
      URL.createObjectURL = vi.fn(() => "blob:picture");
      URL.revokeObjectURL = vi.fn();
      vi.mocked(uploadCreateFlowFile).mockImplementation(
        () =>
          new Promise((resolve, reject) => {
            finish = () =>
              act(async () => resolve({ url: URL_OF_PICTURE } as never));
            fail = () => act(async () => reject(new Error("offline")));
          }),
      );
    });

    async function pickPicture(user: ReturnType<typeof openStep>) {
      const before = vi.mocked(uploadCreateFlowFile).mock.calls.length;
      const png = Uint8Array.from(
        atob(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
        ),
        (char) => char.charCodeAt(0),
      );
      await user.upload(
        document.querySelector<HTMLInputElement>('input[type="file"]')!,
        new File([png], "oak.png", { type: "image/png" }),
      );
      await waitFor(() =>
        expect(uploadCreateFlowFile).toHaveBeenCalledTimes(before + 1),
      );
    }

    it.each([
      ["the only answer", null],
      ["one of several", DRAFT],
    ])("is waited for and saved when it is %s", async (_what, draft) => {
      sessionUser = ANA;
      const user = openStep(draft, <CommunityUploadScreen />);
      await screen.findByRole("button", {
        name: draft ? copy.saveAndExit : copy.exit,
      });
      await pickPicture(user);
      await user.click(await saveButton());
      expect(router.push).not.toHaveBeenCalled();
      await finish();
      await waitFor(() => expect(router.push).toHaveBeenCalledWith("/profile"));
      expect(drafts()).toHaveLength(1);
      expect(drafts()[0].communityAvatarUrl).toBe(URL_OF_PICTURE);
    });

    it("is waited for when it was picked during the save", async () => {
      sessionUser = ANA;
      const saves = hold();
      saveDraft = saves.request;
      const user = openStep(DRAFT, <CommunityUploadScreen />);
      await user.click(await saveButton());
      await waitFor(() => expect(saves.waiting).toHaveLength(1));
      await pickPicture(user);
      saveDraft = ok;
      await saves.answer(ok());
      expect(router.push).not.toHaveBeenCalled();
      await finish();
      await waitFor(() => expect(router.push).toHaveBeenCalledWith("/profile"));
      expect(drafts().at(-1).communityAvatarUrl).toBe(URL_OF_PICTURE);
    });

    it("keeps the person on the step when it fails, where the reason is shown", async () => {
      sessionUser = ANA;
      const user = openStep(DRAFT, <CommunityUploadScreen />);
      await saveButton();
      await pickPicture(user);
      await user.click(await saveButton());
      await fail();
      expect(
        (await screen.findAllByText(messages.logoUpload.failed))
          .length,
      ).toBeGreaterThan(0);
      expect(router.push).not.toHaveBeenCalled();
      await user.click(await saveButton());
      await waitFor(() => expect(router.push).toHaveBeenCalledWith("/profile"));
    });

    describe("and the upload fails during the save", () => {
      const failed = messages.logoUpload.failed;
      const ruleSaved = () => Response.json({ rule: { id: "rule-1" } });

      const targets = [
        {
          what: "a draft",
          draft: DRAFT,
          saved: ok,
          opens: "/profile",
          bodies: drafts,
          holdSaves: (request: typeof saveDraft) => (saveDraft = request),
          picture: (body: Record<string, unknown>) => body.communityAvatarUrl,
        },
        {
          what: "a finished Rule",
          draft: FINISHED_RULE,
          saved: ruleSaved,
          opens: "/",
          bodies: () => calls("/api/rules/rule-1", "PATCH"),
          holdSaves: (request: typeof saveDraft) => (patchRule = request),
          picture: ({ document }: Record<string, unknown>) =>
            JSON.stringify(document).includes(URL_OF_PICTURE)
              ? URL_OF_PICTURE
              : undefined,
        },
      ];

      beforeEach(() => {
        sessionUser = ANA;
        nav.path = "/create/community-upload";
      });

      async function pressAndPick(target: (typeof targets)[number]) {
        const saves = hold();
        target.holdSaves(saves.request);
        const user = openStep(target.draft, <CommunityUploadScreen />);
        await user.click(await saveButton());
        await waitFor(() => expect(saves.waiting).toHaveLength(1));
        await pickPicture(user);
        return { user, saves };
      }

      async function expectStayed() {
        await waitFor(() =>
          expect(
            screen.queryByRole("button", { name: copy.saveAndExit }),
          ).toBeEnabled(),
        );
        expect(screen.getAllByText(failed).length).toBeGreaterThan(0);
        expect(router.push).not.toHaveBeenCalled();
        expect(storedDraft().title).toMatch(DRAFT.title);
        expect(draftSavedMessage.take()).toBeNull();
      }

      async function expectNextPressLeaves(
        user: ReturnType<typeof openStep>,
        target: (typeof targets)[number],
      ) {
        target.holdSaves(target.saved);
        await user.click(await saveButton());
        await waitFor(() =>
          expect(router.push).toHaveBeenCalledWith(target.opens),
        );
        expect(router.push).toHaveBeenCalledTimes(1);
        expect(storedDraft()).toEqual({});
      }

      describe.each(targets)("of $what", (target) => {
        it("before the save returns: it stays, and the next press leaves", async () => {
          const { user, saves } = await pressAndPick(target);
          await fail();
          await saves.answer(target.saved());
          await expectStayed();
          expect(target.bodies()).toHaveLength(1);
          await expectNextPressLeaves(user, target);
        });

        it("after the save returns: it stays, and the next press leaves", async () => {
          const { user, saves } = await pressAndPick(target);
          await saves.answer(target.saved());
          expect(router.push).not.toHaveBeenCalled();
          await fail();
          await expectStayed();
          await expectNextPressLeaves(user, target);
        });

        it("during a second save: it stays, and the next press leaves", async () => {
          const { user, saves } = await pressAndPick(target);
          await type(user, " North");
          await saves.answer(target.saved());
          await waitFor(() => expect(target.bodies()).toHaveLength(2));
          await fail();
          await saves.answer(target.saved());
          await expectStayed();
          expect(storedDraft().title).toBe("Oak Street Garden North");
          await expectNextPressLeaves(user, target);
        });

        it("during the first of two saves: it still stays after the second", async () => {
          const { user, saves } = await pressAndPick(target);
          await fail();
          await type(user, " North");
          await saves.answer(target.saved());
          await waitFor(() => expect(target.bodies()).toHaveLength(2));
          await saves.answer(target.saved());
          await expectStayed();
          await expectNextPressLeaves(user, target);
        });

        it("but a second picture arrives before the save returns: that one is saved and it leaves", async () => {
          const { user, saves } = await pressAndPick(target);
          await fail();
          await pickPicture(user);
          await finish();
          target.holdSaves(target.saved);
          await saves.answer(target.saved());
          await waitFor(() =>
            expect(router.push).toHaveBeenCalledWith(target.opens),
          );
          expect(target.picture(target.bodies().at(-1))).toBe(URL_OF_PICTURE);
        });

        it("but a second picture arrives after the save returns: that one is saved and it leaves", async () => {
          const { user, saves } = await pressAndPick(target);
          await fail();
          await pickPicture(user);
          target.holdSaves(target.saved);
          await saves.answer(target.saved());
          expect(router.push).not.toHaveBeenCalled();
          await finish();
          await waitFor(() =>
            expect(router.push).toHaveBeenCalledWith(target.opens),
          );
          expect(target.picture(target.bodies().at(-1))).toBe(URL_OF_PICTURE);
        });

        it("and so does a second picture: it stays, and the next press leaves", async () => {
          const { user, saves } = await pressAndPick(target);
          await fail();
          await pickPicture(user);
          await saves.answer(target.saved());
          await fail();
          await expectStayed();
          await expectNextPressLeaves(user, target);
        });

        it("before the press: it is not held against that press", async () => {
          const user = openStep(target.draft, <CommunityUploadScreen />);
          await saveButton();
          await pickPicture(user);
          await fail();
          await screen.findAllByText(failed);
          await expectNextPressLeaves(user, target);
        });
      });

      it("stays when the file is one it cannot take", async () => {
        const saves = hold();
        saveDraft = saves.request;
        const user = openStep(DRAFT, <CommunityUploadScreen />);
        await user.click(await saveButton());
        await waitFor(() => expect(saves.waiting).toHaveLength(1));
        await user.upload(
          document.querySelector<HTMLInputElement>('input[type="file"]')!,
          new File([], "oak.png", { type: "image/png" }),
        );
        const words = messages.logoUpload.invalidType;
        await screen.findAllByText(words);
        await saves.answer(ok());
        await waitFor(() =>
          expect(storedDraft().serverDraftRevision).toBe(SAVED_AT),
        );
        expect(screen.getAllByText(words).length).toBeGreaterThan(0);
        expect(router.push).not.toHaveBeenCalled();
        saveDraft = ok;
        await user.click(await saveButton());
        await waitFor(() =>
          expect(router.push).toHaveBeenCalledWith("/profile"),
        );
      });

      it("says so on the step the person has gone on to", async () => {
        const saves = hold();
        saveDraft = saves.request;
        const user = openStep(DRAFT, <LeavableUpload />);
        await user.click(await saveButton());
        await waitFor(() => expect(saves.waiting).toHaveLength(1));
        await pickPicture(user);
        nav.path = "/create/community-name";
        await user.click(screen.getByRole("button", { name: "Next step" }));
        await type(user, " North");
        await fail();
        saveDraft = ok;
        await saves.answer(ok());
        expect(
          await screen.findByText(messages.create.upload.logoFailedTitle),
        ).toBeVisible();
        expect(router.push).not.toHaveBeenCalled();
      });

      it("stays when it fails while the press still waits for the session", async () => {
        let answer = () => {};
        const respond = vi.mocked(fetch).getMockImplementation()!;
        vi.mocked(fetch).mockImplementation(async (input, init) => {
          if (!String(input).includes("session")) return respond(input, init);
          await new Promise<void>((resolve) => (answer = resolve));
          return respond(input, init);
        });
        const user = openStep(DRAFT, <CommunityUploadScreen />);
        await user.click(
          await screen.findByRole("button", {
            name: new RegExp(`^(${copy.exit}|${copy.saveAndExit})$`),
          }),
        );
        await pickPicture(user);
        await fail();
        await act(async () => answer());
        await expectStayed();
        await user.click(await saveButton());
        await waitFor(() =>
          expect(router.push).toHaveBeenCalledWith("/profile"),
        );
      });

      it("stays while a guest's link is sent, and the next press leaves", async () => {
        sessionUser = null;
        localStorage.setItem(PENDING_KEY, "save-1");
        const sends = hold();
        sendLink = sends.request;
        const user = openStep(
          { ...DRAFT, communitySaveEmail: EMAIL },
          <CommunityUploadScreen />,
        );
        await user.click(await saveButton());
        await waitFor(() => expect(sends.waiting).toHaveLength(1));
        await pickPicture(user);
        await fail();
        await sends.answer(Response.json({ ok: true }));
        await expectStayed();
        expect(saveLinkSentMessage.take()).toBeNull();
        sendLink = () => Response.json({ ok: true });
        await user.click(await saveButton());
        await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
      });
    });

    it("stays in a guest's browser when it was picked while the link was sent", async () => {
      localStorage.setItem(PENDING_KEY, "save-1");
      const sends = hold();
      sendLink = sends.request;
      const user = openStep(
        { ...DRAFT, communitySaveEmail: EMAIL },
        <CommunityUploadScreen />,
      );
      await user.click(await saveButton());
      await waitFor(() => expect(sends.waiting).toHaveLength(1));
      await pickPicture(user);
      sendLink = () => Response.json({ ok: true });
      await sends.answer(Response.json({ ok: true }));
      expect(router.push).not.toHaveBeenCalled();
      await finish();
      await waitFor(() => expect(router.push).toHaveBeenCalledWith("/"));
      expect(storedDraft().communityAvatarUrl).toBe(URL_OF_PICTURE);
    });
  });
});
