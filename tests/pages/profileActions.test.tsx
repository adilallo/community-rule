import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import {
  cleanup,
  renderWithProviders,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";
import messages from "../../messages/en/index";
import { duplicatePublishedRule } from "../../lib/create/api";
import {
  duplicateUseCaseTemplate,
  makeCopyPublishedRule,
} from "../../lib/create/copyRequests";
import ProfilePageClient from "../../app/(app)/profile/ProfilePageClient";
import {
  draftStorage,
  ownCopy,
  rememberLastAccount,
  resetDraftAccount,
  withDraftCopy,
} from "../../lib/create/draftAccount";
import { createFlowStateForEditingPublishedRule } from "../../lib/create/beginEditingPublishedRule";
import { resetAnonymousDraftWriteTracking } from "../../app/(app)/create/utils/anonymousDraftStorage";
import draftQuestion from "../../messages/en/components/draftQuestion.json";

const router = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  refresh: vi.fn(),
  back: vi.fn(),
  prefetch: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => router,
  usePathname: () => "/profile",
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

const copy = messages.pages.profile;
const OWNER = { id: "u1", email: "ana@example.org" };
const RULE = {
  id: "r1",
  title: "Oak Street Garden",
  summary: "We grow food on a shared lot.",
  role: "owner",
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};
const DRAFT = { payload: { title: "Mill Lane Tenants" }, updatedAt: RULE.updatedAt };

type Reply = { status?: number; body?: unknown } | Promise<Response>;
let replies: Record<string, () => Reply>;

const failed = {
  status: 500,
  body: { error: { code: "internal_error", message: "ECONNREFUSED 10.0.0.4" } },
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  resetDraftAccount();
  resetAnonymousDraftWriteTracking();
  window.history.replaceState(null, "", "/profile");
  replies = {
    "GET /api/auth/session": () => ({ body: { user: OWNER } }),
    "GET /api/rules/me": () => ({ body: { rules: [RULE] } }),
    "GET /api/drafts/me": () => ({ body: { draft: DRAFT } }),
    "PUT /api/auth/guest-claims": () => ({ body: { rules: [] } }),
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, init?: RequestInit) => {
      const key = `${init?.method ?? "GET"} ${input}`;
      const reply = replies[key]?.() ?? { body: {} };
      if (reply instanceof Promise) return reply;
      return new Response(JSON.stringify(reply.body ?? {}), {
        status: reply.status ?? 200,
        headers: { "Content-Type": "application/json" },
      });
    }),
  );
});

async function openProfile() {
  const user = userEvent.setup();
  renderWithProviders(<ProfilePageClient />);
  await screen.findAllByText(RULE.title);
  return user;
}

function liveRegionsSaying(text: string | RegExp): Element[] {
  return [
    ...document.querySelectorAll('[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"]'),
  ].filter((el) =>
    typeof text === "string"
      ? el.textContent?.includes(text)
      : text.test(el.textContent ?? ""),
  );
}

describe("Profile: after an email change", () => {
  it("names the new address in one toast that is announced once", async () => {
    window.history.replaceState(null, "", "/profile?email_change=ok");
    await openProfile();
    expect(
      await screen.findByText("Your account email is changed"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("You log in with ana@example.org from now on."),
    ).toBeInTheDocument();
    expect(liveRegionsSaying("Your account email is changed")).toHaveLength(1);
  });
});

describe("Profile: logging out", () => {
  it("moves focus to the heading and announces it once", async () => {
    replies["POST /api/auth/logout"] = () => ({ body: { ok: true } });
    const user = await openProfile();
    const regionsBefore = screen.getAllByRole("status");
    await user.click(screen.getByRole("button", { name: copy.optionLogout }));
    await screen.findByText(copy.signInPrompt);
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { level: 1, name: copy.signInPrompt }),
      ).toHaveFocus(),
    );
    await waitFor(() =>
      expect(liveRegionsSaying(copy.loggedOut)).toHaveLength(1),
    );
    // A region that arrives with its words is not announced.
    expect(regionsBefore).toContain(liveRegionsSaying(copy.loggedOut)[0]);
  });

  it("stays on Profile when the server still has the session", async () => {
    replies["POST /api/auth/logout"] = () => failed;
    localStorage.setItem("create-flow-anonymous", '{"title":"Mill Lane"}');
    const user = await openProfile();
    await user.click(screen.getByRole("button", { name: copy.optionLogout }));
    expect(await screen.findByText(copy.actionError)).toBeInTheDocument();
    expect(screen.queryByText(copy.signInPrompt)).not.toBeInTheDocument();
    expect(draftStorage.getItem("create-flow-anonymous")).toContain("Mill Lane");
  });

  it("finishes when only the answer was lost and the session has ended", async () => {
    replies["POST /api/auth/logout"] = () => {
      replies["GET /api/auth/session"] = () => ({ body: { user: null } });
      return failed;
    };
    const user = await openProfile();
    await user.click(screen.getByRole("button", { name: copy.optionLogout }));
    expect(await screen.findByText(copy.signInPrompt)).toBeInTheDocument();
  });

  it("does not tell a reader who arrives logged out that they logged out", async () => {
    replies["GET /api/auth/session"] = () => ({ body: { user: null } });
    renderWithProviders(<ProfilePageClient />);
    await screen.findByText(copy.signInPrompt);
    expect(screen.queryByText(copy.loggedOut)).not.toBeInTheDocument();
  });
});

describe("Profile: answers that are only in this browser", () => {
  const question = draftQuestion.logOut;
  const SAVED_NOW = "2026-12-02T10:00:00.000Z";

  /** The names of every draft this browser holds. */
  const draftsHere = () =>
    Object.keys(localStorage)
      .filter((name) => name.startsWith("create-flow-anonymous"))
      .map((name) => localStorage.getItem(name) ?? "")
      .filter((value) => value.startsWith("{"))
      .map((value) => JSON.parse(value).title);

  const writeHere = (draft: object) =>
    withDraftCopy(ownCopy(OWNER.id), () =>
      draftStorage.setItem("create-flow-anonymous", JSON.stringify(draft)),
    );

  const requests = () =>
    vi
      .mocked(fetch)
      .mock.calls.map(([input, init]) => `${init?.method ?? "GET"} ${input}`);

  const sentDraft = () => {
    const call = vi
      .mocked(fetch)
      .mock.calls.find(
        ([input, init]) =>
          input === "/api/drafts/me" && init?.method === "PUT",
      );
    return call ? JSON.parse(String(call[1]?.body)).payload : undefined;
  };

  const pressLogOut = (user: ReturnType<typeof userEvent.setup>) =>
    user.click(screen.getByRole("button", { name: copy.optionLogout }));

  const refuse = () => {
    replies["PUT /api/drafts/me"] = () => ({
      status: 409,
      body: {
        error: { code: "conflict", message: "Another draft is saved" },
        details: { anotherDraft: DRAFT.updatedAt },
      },
    });
  };

  beforeEach(() => {
    rememberLastAccount(OWNER);
    replies["GET /api/drafts/me"] = () => ({ body: { draft: null } });
    replies["PUT /api/drafts/me"] = () => ({
      body: { draft: { updatedAt: SAVED_NOW } },
    });
    replies["POST /api/auth/logout"] = () => ({ body: { ok: true } });
  });

  it("saves them to the account before it logs out", async () => {
    writeHere({ title: "River Choir" });
    const user = await openProfile();
    await pressLogOut(user);
    await screen.findByText(copy.signInPrompt);
    expect(sentDraft()).toMatchObject({ title: "River Choir" });
    expect(requests().indexOf("PUT /api/drafts/me")).toBeLessThan(
      requests().indexOf("POST /api/auth/logout"),
    );
    expect(draftsHere()).toEqual([]);
  });

  it("saves a draft written before they logged in", async () => {
    localStorage.setItem("create-flow-anonymous", '{"title":"River Choir"}');
    const user = await openProfile();
    await pressLogOut(user);
    await screen.findByText(copy.signInPrompt);
    expect(sentDraft()).toMatchObject({ title: "River Choir" });
    expect(draftsHere()).toEqual([]);
  });

  it.each([
    { when: "the account has another draft", answer: refuse },
    {
      when: "they could not be saved",
      answer: () => {
        replies["PUT /api/drafts/me"] = () => failed;
      },
    },
  ])("asks first when $when", async ({ answer }) => {
    answer();
    writeHere({ title: "River Choir" });
    const user = await openProfile();
    await pressLogOut(user);

    expect(
      await screen.findByRole("heading", { name: question.title }),
    ).toBeInTheDocument();
    expect(screen.getByText(question.description)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: question.keep }));
    await waitFor(() =>
      expect(
        screen.queryByRole("heading", { name: question.title }),
      ).not.toBeInTheDocument(),
    );
    expect(requests()).not.toContain("POST /api/auth/logout");
    expect(draftsHere()).toEqual(["River Choir"]);

    await pressLogOut(user);
    const dialog = await screen.findByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: question.proceed }),
    );
    await screen.findByText(copy.signInPrompt);
    expect(draftsHere()).toEqual([]);
  });

  const GONE = "r-gone";
  it.each([
    {
      rule: "was deleted",
      answer: { status: 404, body: { error: { code: "not_found" } } },
    },
    { rule: "cannot be read", answer: failed },
  ])("asks first about changes to a Rule that $rule", async ({ answer }) => {
    refuse();
    replies[`GET /api/rules/${GONE}`] = () => answer;
    writeHere({ title: "River Choir", editingPublishedRuleId: GONE });
    const user = await openProfile();
    await user.click(
      await screen.findByRole("button", { name: "Continue River Choir" }),
    );
    expect(router.push).toHaveBeenCalledWith("/create/edit-rule");

    await pressLogOut(user);
    await user.click(
      await screen.findByRole("button", { name: question.keep }),
    );
    expect(requests()).not.toContain("POST /api/auth/logout");
    expect(draftsHere()).toEqual(["River Choir"]);

    await pressLogOut(user);
    await user.click(
      await screen.findByRole("button", { name: question.proceed }),
    );
    await screen.findByText(copy.signInPrompt);
    expect(draftsHere()).toEqual([]);
  });

  it.each([
    { copyIs: "drops an unchanged copy of", title: RULE.title, left: [] },
    {
      copyIs: "keeps the changes to",
      title: "Oak Street Orchard",
      left: ["Oak Street Orchard"],
    },
  ])("$copyIs a Rule that is deleted here", async ({ title, left }) => {
    const rule = { ...RULE, document: { sections: [] } };
    const gone = { status: 404, body: { error: { code: "not_found" } } };
    replies[`GET /api/rules/${RULE.id}`] = () => ({
      body: { rule, viewerIsOwner: true },
    });
    replies[`DELETE /api/rules/${RULE.id}`] = () => {
      replies[`GET /api/rules/${RULE.id}`] = () => gone;
      return { body: { ok: true } };
    };
    writeHere({ ...createFlowStateForEditingPublishedRule(rule), title });
    const user = await openProfile();
    await user.click(
      screen.getByRole("button", { name: `Delete ${RULE.title}` }),
    );
    await user.click(
      await screen.findByRole("button", { name: copy.deleteRuleConfirmCta }),
    );
    await screen.findByText(
      copy.ruleDeletedTitle.replace("{{title}}", RULE.title),
    );
    await waitFor(() =>
      expect(screen.queryAllByText(copy.draftInBrowserBadge)).toHaveLength(
        left.length,
      ),
    );
    expect(draftsHere()).toEqual(left);
  });

  describe("and a finished Rule in no account", () => {
    const FIND = "PUT /api/auth/guest-claims";
    const garden = { id: "r9", title: "Garden norms" };
    const offer = {
      name: copy.guestClaimsTitleOne.replace("{email}", OWNER.email),
    };

    beforeEach(() => {
      replies[FIND] = () => {
        replies["GET /api/auth/session"] = () => ({
          body: { user: OWNER, pendingGuestRules: [garden] },
        });
        return { body: { rules: [garden] } };
      };
    });

    it("asks first, and offers it again on Keep", async () => {
      const user = await openProfile();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      await pressLogOut(user);
      const dialog = await screen.findByRole("dialog", {
        name: question.ruleTitle,
      });
      expect(dialog).toHaveTextContent(
        question.ruleDescription.replace("{name}", garden.title),
      );
      await user.click(
        within(dialog).getByRole("button", { name: question.keep }),
      );
      expect(await screen.findByRole("dialog", offer)).toHaveTextContent(
        garden.title,
      );
      expect(requests()).not.toContain("POST /api/auth/logout");

      await user.keyboard("{Escape}");
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
      expect(
        screen.getByRole("button", { name: copy.optionLogout }),
      ).toHaveFocus();

      await pressLogOut(user);
      await user.click(
        await screen.findByRole("button", { name: question.keep }),
      );
      expect(await screen.findByRole("dialog", offer)).toBeInTheDocument();
    });

    it("logs out after Log out", async () => {
      const user = await openProfile();
      await pressLogOut(user);
      await user.click(
        within(await screen.findByRole("dialog")).getByRole("button", {
          name: question.proceed,
        }),
      );
      expect(await screen.findByText(copy.signInPrompt)).toBeInTheDocument();
      expect(requests()).toContain("POST /api/auth/logout");
    });

    it("stays logged in when it cannot be read", async () => {
      replies[FIND] = () => failed;
      const user = await openProfile();
      await pressLogOut(user);
      expect(await screen.findByText(copy.actionError)).toBeInTheDocument();
      expect(requests()).not.toContain("POST /api/auth/logout");
      expect(
        screen.getByRole("button", { name: copy.optionLogout }),
      ).toBeEnabled();
    });
  });

  it("asks when a second draft waits here", async () => {
    writeHere({ title: "River Choir" });
    localStorage.setItem("create-flow-anonymous", '{"title":"Hill Library"}');
    const user = await openProfile();
    await pressLogOut(user);
    await user.click(
      await screen.findByRole("button", { name: question.keep }),
    );
    expect(requests()).not.toContain("POST /api/auth/logout");
    expect(draftsHere().sort()).toEqual(["Hill Library", "River Choir"]);
  });

  it("logs out once when the button is pressed twice", async () => {
    writeHere({ title: "River Choir" });
    const user = await openProfile();
    await user.dblClick(
      screen.getByRole("button", { name: copy.optionLogout }),
    );
    await screen.findByText(copy.signInPrompt);
    expect(
      requests().filter((name) => name === "POST /api/auth/logout"),
    ).toHaveLength(1);
  });

  it("shows the draft and opens it", async () => {
    writeHere({ title: "River Choir" });
    const user = await openProfile();
    expect(await screen.findByText(copy.draftInBrowserBadge)).toBeVisible();
    await user.click(
      screen.getByRole("button", { name: "Continue River Choir" }),
    );
    expect(router.push).toHaveBeenCalledWith(
      expect.stringMatching(/^\/create\//),
    );
    expect(requests()).not.toContain("PUT /api/drafts/me");
  });

  it("shows the lists while the Rule it changes is still being read", async () => {
    let answer = (_rule: Response) => {};
    replies[`GET /api/rules/${RULE.id}`] = () =>
      new Promise((resolve) => {
        answer = resolve;
      });
    writeHere({ title: "River Choir", editingPublishedRuleId: RULE.id });
    await openProfile();
    expect(screen.queryByText(copy.draftInBrowserBadge)).toBeNull();
    answer(Response.json(failed.body, { status: failed.status }));
    expect(await screen.findByText(copy.draftInBrowserBadge)).toBeVisible();
  });

  it("shows it beside another draft on the account", async () => {
    replies["GET /api/drafts/me"] = () => ({ body: { draft: DRAFT } });
    writeHere({ title: "River Choir" });
    await openProfile();
    expect(
      await screen.findByRole("button", { name: "Continue River Choir" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Continue Mill Lane Tenants" }),
    ).toBeInTheDocument();
  });

  it("shows one card for the account's draft with newer answers here", async () => {
    replies["GET /api/drafts/me"] = () => ({ body: { draft: DRAFT } });
    const deletion = `DELETE /api/drafts/me?revision=${encodeURIComponent(DRAFT.updatedAt)}`;
    replies[deletion] = () => {
      replies["GET /api/drafts/me"] = () => ({ body: { draft: null } });
      return { body: { ok: true } };
    };
    writeHere({
      title: "Mill Lane Neighbours",
      serverDraftRevision: DRAFT.updatedAt,
    });
    const user = await openProfile();
    expect(await screen.findByText(copy.draftInBrowserBadge)).toBeVisible();
    expect(screen.queryByText(copy.draftInProgressBadge)).toBeNull();

    await user.click(
      screen.getByRole("button", { name: "Delete Mill Lane Neighbours" }),
    );
    await user.click(
      await screen.findByRole("button", { name: copy.deleteDraftConfirmCta }),
    );
    await waitFor(() =>
      expect(screen.queryByText(copy.draftInBrowserBadge)).toBeNull(),
    );
    expect(draftsHere()).toEqual([]);
  });

  it("does not show a draft the account has too", async () => {
    replies["GET /api/drafts/me"] = () => ({ body: { draft: DRAFT } });
    writeHere(DRAFT.payload);
    await openProfile();
    expect(await screen.findByText(copy.draftInProgressBadge)).toBeVisible();
    expect(screen.queryByText(copy.draftInBrowserBadge)).toBeNull();
  });

  it("deletes only the draft in this browser", async () => {
    replies["GET /api/drafts/me"] = () => ({ body: { draft: DRAFT } });
    writeHere({ title: "River Choir" });
    const user = await openProfile();
    await user.click(
      await screen.findByRole("button", { name: "Delete River Choir" }),
    );
    await user.click(
      await screen.findByRole("button", { name: copy.deleteDraftConfirmCta }),
    );
    await waitFor(() =>
      expect(screen.queryByText(copy.draftInBrowserBadge)).toBeNull(),
    );
    expect(draftsHere()).toEqual([]);
    expect(requests().filter((name) => name.startsWith("DELETE"))).toEqual([]);
    expect(screen.getByText(copy.draftInProgressBadge)).toBeVisible();
  });
});

describe("Profile: what could not be read", () => {
  it("does not hide a draft that failed to load behind the No Rules card", async () => {
    replies["GET /api/rules/me"] = () => ({ body: { rules: [] } });
    replies["GET /api/drafts/me"] = () => failed;
    const user = userEvent.setup();
    renderWithProviders(<ProfilePageClient />);
    await screen.findByText(copy.draftLoadBannerTitle);
    expect(liveRegionsSaying(/could not load/i)).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: /close|dismiss/i }));
    expect(screen.queryByText(copy.draftLoadBannerTitle)).not.toBeInTheDocument();
    expect(screen.queryByText(copy.emptyCardTitle)).not.toBeInTheDocument();
    expect(screen.queryByText(copy.welcomeTitleNoRules)).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  });

  it("shows one message when neither the Rules nor the draft loaded", async () => {
    replies["GET /api/rules/me"] = () => failed;
    replies["GET /api/drafts/me"] = () => failed;
    renderWithProviders(<ProfilePageClient />);
    await screen.findByText(copy.rulesLoadBannerTitle);
    expect(liveRegionsSaying(/could not load/i)).toHaveLength(1);
  });

  it("offers Try again, not Log in, when the session check failed", async () => {
    replies["GET /api/auth/session"] = () => failed;
    const user = userEvent.setup();
    renderWithProviders(<ProfilePageClient />);
    expect(
      await screen.findByText(copy.profileLoadFailedTitle),
    ).toBeInTheDocument();
    expect(screen.queryByText(copy.signInPrompt)).not.toBeInTheDocument();

    replies["GET /api/auth/session"] = () => ({ body: { user: OWNER } });
    await user.click(
      screen.getByRole("button", { name: copy.profileLoadFailedRetry }),
    );
    await screen.findAllByText(RULE.title);
    await waitFor(() =>
      expect(screen.getByRole("heading", { level: 1 })).toHaveFocus(),
    );
  });
});

describe("Profile: making a copy of a Rule", () => {
  const COPY = {
    ...RULE,
    id: "r2",
    title: "Oak Street Garden 2",
  };

  it("says which copy is ready and moves to its card, also when the message closes", async () => {
    replies["POST /api/rules/r1/duplicate"] = () => {
      replies["GET /api/rules/me"] = () => ({ body: { rules: [COPY, RULE] } });
      return { body: { rule: { id: COPY.id, title: COPY.title } } };
    };
    const user = await openProfile();
    await user.click(
      screen.getByRole("button", { name: `Make a copy of ${RULE.title}` }),
    );

    await screen.findByText(copy.duplicateSuccessTitle);
    expect(liveRegionsSaying(copy.duplicateSuccessTitle)).toHaveLength(1);
    expect(liveRegionsSaying(COPY.title)).toHaveLength(1);
    const card = screen.getByRole("link", { name: COPY.title });
    await waitFor(() => expect(card).toHaveFocus());

    await user.click(screen.getByRole("button", { name: /close|dismiss/i }));
    expect(
      screen.queryByText(copy.duplicateSuccessTitle),
    ).not.toBeInTheDocument();
    expect(card).toHaveFocus();
  });

  it("greets the person as usual, also when the Rule itself was just finished", async () => {
    const now = new Date().toISOString();
    replies["GET /api/rules/me"] = () => ({
      body: { rules: [{ ...RULE, createdAt: now }] },
    });
    replies["POST /api/rules/r1/duplicate"] = () => {
      replies["GET /api/rules/me"] = () => ({
        body: {
          rules: [
            { ...COPY, createdAt: now },
            { ...RULE, createdAt: now },
          ],
        },
      });
      return { body: { rule: { id: COPY.id, title: COPY.title } } };
    };
    const user = await openProfile();
    const usual = { level: 1, name: copy.welcomeTitleReturn };
    expect(
      screen.getByRole("heading", { level: 1, name: copy.welcomeTitle }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: `Make a copy of ${RULE.title}` }),
    );
    await screen.findByText(copy.duplicateSuccessTitle);
    expect(screen.getByRole("heading", usual)).toBeInTheDocument();
    cleanup();

    await openProfile();
    expect(screen.getByRole("heading", usual)).toBeInTheDocument();
  });

  describe.each([
    [
      "an example Rule",
      () => duplicateUseCaseTemplate("mutual-aid", RULE.title, null),
    ],
    ["an invitation", () => makeCopyPublishedRule("r9", RULE.title, null)],
    ["Profile", () => duplicatePublishedRule("r9")],
  ])("from %s", (_from, makeCopy) => {
    const now = new Date().toISOString();
    const made = { ...RULE, id: "copy", createdAt: now };

    beforeEach(async () => {
      const reply = () => ({ body: { rule: { ...made, document: {} } } });
      replies["POST /api/use-cases/mutual-aid/duplicate"] = reply;
      replies["POST /api/rules/r9/make-copy"] = reply;
      replies["POST /api/rules/r9/duplicate"] = reply;
      replies["GET /api/drafts/me"] = () => ({ body: { draft: null } });
      expect(await makeCopy()).toMatchObject({ ok: true, id: made.id });
    });

    it.each([
      ["greets the person as usual", [made], copy.welcomeTitleReturn],
      [
        "still says a Rule finished beside it is ready",
        [made, { ...RULE, createdAt: now }],
        copy.welcomeTitle,
      ],
    ])("%s", async (_name, rules, name) => {
      replies["GET /api/rules/me"] = () => ({ body: { rules } });
      await openProfile();
      expect(
        screen.getByRole("heading", { level: 1, name }),
      ).toBeInTheDocument();
    });
  });
});

describe("Profile: opening a Rule from its card", () => {
  it("reaches the name first and then each button with Tab", async () => {
    const user = await openProfile();
    const name = screen.getByRole("link", { name: RULE.title });
    name.focus();
    for (const button of [
      `Invite your members to ${RULE.title}`,
      `Make a copy of ${RULE.title}`,
      `Delete ${RULE.title}`,
    ]) {
      await user.tab();
      expect(screen.getByRole("button", { name: button })).toHaveFocus();
    }
  });

  it("opens the draft from its name, and not from the rest of the card", async () => {
    const user = await openProfile();
    const name = screen.getByRole("button", { name: "Mill Lane Tenants" });
    await user.click(name.closest('[role="article"]')!);
    expect(router.push).not.toHaveBeenCalled();

    name.focus();
    await user.tab();
    expect(
      screen.getByRole("button", { name: "Continue Mill Lane Tenants" }),
    ).toHaveFocus();
    name.focus();
    await user.keyboard("{Enter}");
    await waitFor(() =>
      expect(router.push).toHaveBeenCalledWith(
        expect.stringMatching(/^\/create\//),
      ),
    );
  });
});

describe("Profile: names", () => {
  it("greets a returning person without their email address", async () => {
    await openProfile();
    expect(
      screen.getByRole("heading", { level: 1, name: "Welcome back" }),
    ).toBeInTheDocument();
  });

  it("puts the Rule's name in every card action", async () => {
    await openProfile();
    for (const name of [
      "Continue Mill Lane Tenants",
      "Delete Mill Lane Tenants",
      "Delete Oak Street Garden",
    ]) {
      expect(screen.getByRole("button", { name })).toBeInTheDocument();
    }
  });
});
