// The dialogs. tests/pages/profileActions.test.tsx holds the rest of Profile's actions.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";
import {
  cleanup,
  renderWithProviders,
  screen,
  waitFor,
  within,
} from "../utils/test-utils";
import {
  keepWordsOf,
  keepWordsSavedFor,
  ownersOfKeptWords,
} from "../utils/keptWords";
import draftQuestion from "../../messages/en/components/draftQuestion.json";
import messages from "../../messages/en/index";
import ProfilePageClient from "../../app/(app)/profile/ProfilePageClient";
import {
  draftStorage,
  lastAccountId,
  nextCopy,
  ownCopy,
  rememberLastAccount,
  withDraftCopy,
} from "../../lib/create/draftAccount";
import { keepShare, takeKeptShare } from "../../lib/create/keptShare";
import { CREATE_FLOW_LAST_PUBLISHED_KEY } from "../../lib/create/lastPublishedRule";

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
const NEW = {
  ruleDeleted: copy.ruleDeletedTitle.replace("{{title}}", "Oak Street Garden"),
  ruleDeletedBody: copy.ruleDeletedDescription,
  sentTitle: copy.emailChangeSentTitle,
  sentBody: copy.emailChangeSentDescription.replace(
    "{{email}}",
    "ana.new@example.org",
  ),
  exportPdfNamed: messages.modals.deleteAccount.exportPdfNamed.replace(
    "{{title}}",
    "Oak Street Garden",
  ),
};
const OWNER = { id: "u1", email: "ana@example.org" };
const RULE = {
  id: "r1",
  title: "Oak Street Garden",
  summary: "We grow food on a shared lot.",
  role: "owner",
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};
const DRAFT = {
  payload: { title: "Mill Lane Tenants" },
  updatedAt: RULE.updatedAt,
};
/** Only the version on the card, so a newer one stays. */
const DELETE_DRAFT = `DELETE /api/drafts/me?revision=${encodeURIComponent(DRAFT.updatedAt)}`;

type Reply = { status?: number; body?: unknown } | Promise<Response>;
let replies: Record<string, () => Reply>;
let calls: Array<{ key: string; body: unknown }>;
/** What each request named as the account on the page. */
let named: Array<{ key: string; account: string | null }>;

const failed = {
  status: 500,
  body: { error: { code: "internal_error", message: "ECONNREFUSED 10.0.0.4" } },
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, "", "/profile");
  calls = [];
  named = [];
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
      calls.push({
        key,
        body: typeof init?.body === "string" ? JSON.parse(init.body) : null,
      });
      named.push({
        key,
        account: new Headers(init?.headers).get("X-Shown-Account"),
      });
      const reply = replies[key]?.() ?? { body: {} };
      if (reply instanceof Promise) return reply;
      return new Response(JSON.stringify(reply.body ?? {}), {
        status: reply.status ?? 200,
        headers: { "Content-Type": "application/json" },
      });
    }),
  );
});

const sent = (key: string) => calls.filter((call) => call.key === key);
const shownAccounts = (key: string) =>
  named.filter((call) => call.key === key).map((call) => call.account);

function cardButton(cardTitle: string, name: string | RegExp): HTMLElement {
  const heading = screen.getAllByText(cardTitle)[0];
  let node: HTMLElement | null = heading;
  while (node && within(node).queryAllByRole("button", { name }).length === 0) {
    node = node.parentElement;
  }
  return within(node as HTMLElement).getAllByRole("button", { name })[0];
}

async function openProfile() {
  const user = userEvent.setup();
  renderWithProviders(<ProfilePageClient />);
  await screen.findAllByText(RULE.title);
  return user;
}

/** The control's own description or a live region has to carry the words. */
function expectTiedTo(control: HTMLElement, text: string) {
  const ids = (control.getAttribute("aria-describedby") ?? "").split(" ");
  expect(
    ids.map((id) => document.getElementById(id)?.textContent ?? "").join(" "),
  ).toContain(text);
}

function liveRegionsSaying(text: string | RegExp): Element[] {
  return [
    ...document.querySelectorAll(
      '[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"]',
    ),
  ].filter((el) =>
    typeof text === "string"
      ? el.textContent?.includes(text)
      : text.test(el.textContent ?? ""),
  );
}

describe("Profile: deleting a draft", () => {
  it("keeps the dialog, the pressed button and the browser copy when the server fails", async () => {
    replies[DELETE_DRAFT] = () => failed;
    localStorage.setItem(
      "create-flow-anonymous",
      '{"title":"Mill Lane Tenants"}',
    );
    const user = await openProfile();
    await user.click(cardButton("Mill Lane Tenants", /^Delete\b/));
    const confirm = within(screen.getByRole("dialog")).getByRole("button", {
      name: copy.deleteDraftConfirmCta,
    });
    await user.click(confirm);

    const dialog = await screen.findByRole("dialog");
    await waitFor(() =>
      expect(dialog).toHaveTextContent(copy.deleteDraftFailed),
    );
    expect(dialog).not.toHaveTextContent("ECONNREFUSED");
    expectTiedTo(
      within(dialog).getByRole("button", { name: copy.deleteDraftConfirmCta }),
      copy.deleteDraftFailed,
    );
    expect(document.activeElement).toBe(
      within(dialog).getByRole("button", { name: copy.deleteDraftConfirmCta }),
    );
    expect(draftStorage.getItem("create-flow-anonymous")).toContain(
      "Mill Lane",
    );
  });

  it("clears the browser copy only once the server has deleted it", async () => {
    let storedWhenAsked: string | null = null;
    replies[DELETE_DRAFT] = () => {
      storedWhenAsked = draftStorage.getItem("create-flow-anonymous");
      replies["GET /api/drafts/me"] = () => ({ body: { draft: null } });
      return { body: { ok: true } };
    };
    localStorage.setItem(
      "create-flow-anonymous",
      '{"title":"Mill Lane Tenants"}',
    );
    const user = await openProfile();
    await user.click(cardButton("Mill Lane Tenants", /^Delete\b/));
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: copy.deleteDraftConfirmCta,
      }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(storedWhenAsked).toContain("Mill Lane");
    expect(draftStorage.getItem("create-flow-anonymous")).toBeNull();
  });

  describe("with words kept on cards", () => {
    const waiting = `saved for ${OWNER.id}`;

    async function deleteDraft(afterwards: () => Reply) {
      replies[DELETE_DRAFT] = () => {
        replies["GET /api/drafts/me"] = afterwards;
        return { body: { ok: true } };
      };
      const user = await openProfile();
      await user.click(cardButton("Mill Lane Tenants", /^Delete\b/));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: copy.deleteDraftConfirmCta,
        }),
      );
      await waitFor(() =>
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
      );
    }
    const gone = () => ({ body: { draft: null } });

    beforeEach(() => {
      keepWordsOf("r1", undefined);
      keepWordsSavedFor(OWNER.id);
      keepWordsSavedFor("u2");
    });

    it.each<[string, string | null, string[]]>([
      [
        "the draft's own go, with its copy here",
        '{"title":"Mill Lane Tenants"}',
        ["r1", "saved for u2"],
      ],
      ["the draft's own go", null, ["r1", "saved for u2"]],
      [
        "those of another new draft in this browser stay",
        '{"title":"River Repair Club"}',
        ["r1", "draft", "saved for u2"],
      ],
    ])("%s", async (_what, inBrowser, owners) => {
      if (inBrowser) localStorage.setItem("create-flow-anonymous", inBrowser);
      await deleteDraft(gone);
      expect(ownersOfKeptWords()).toEqual(owners);
    });

    it("those that wait stay when nobody knows whether it is gone", async () => {
      localStorage.setItem(
        "create-flow-anonymous",
        '{"title":"River Repair Club"}',
      );
      await deleteDraft(() => failed);
      expect(ownersOfKeptWords()).toContain(waiting);
    });

    it("those that wait stay when another person has logged in", async () => {
      await deleteDraft(() => {
        replies["GET /api/auth/session"] = () => ({
          body: { user: { id: "u2", email: "ro@example.org" } },
        });
        return gone();
      });
      expect(withDraftCopy(ownCopy(OWNER.id), ownersOfKeptWords)).toContain(
        waiting,
      );
    });
  });
});

describe("Profile: the button while something is being deleted", () => {
  const account = messages.modals.deleteAccount;

  it.each([
    {
      what: "a Rule",
      key: `DELETE /api/rules/${RULE.id}`,
      open: () => cardButton(RULE.title, /^Delete\b/),
      confirm: copy.deleteRuleConfirmCta,
      failure: copy.deleteRuleFailed,
    },
    {
      what: "a draft",
      key: DELETE_DRAFT,
      open: () => cardButton("Mill Lane Tenants", /^Delete\b/),
      confirm: copy.deleteDraftConfirmCta,
      failure: copy.deleteDraftFailed,
    },
    {
      what: "the account",
      key: "DELETE /api/user/me",
      open: () => screen.getByRole("button", { name: copy.deleteAccount }),
      confirm: account.confirm,
      failure: copy.deleteAccountUnconfirmed,
    },
  ])(
    "says Deleting and keeps focus while $what is deleted, once",
    async ({ what, key, open, confirm, failure }) => {
      let answer = () => {};
      replies[key] = () =>
        new Promise((resolve) => {
          answer = () =>
            resolve(Response.json(failed.body, { status: failed.status }));
        });
      const user = await openProfile();
      await user.click(open());
      const dialog = screen.getByRole("dialog");
      const button = within(dialog).getByRole("button", { name: confirm });
      if (what === "the account") {
        expect(button).toBeDisabled();
        await user.click(within(dialog).getByRole("checkbox"));
      }
      await user.click(button);

      expect(button).toHaveAttribute("aria-busy", "true");
      expect(button).toHaveFocus();
      await waitFor(() => expect(button).toHaveAccessibleName("Deleting"));
      await user.click(button);
      expect(sent(key)).toHaveLength(1);

      answer();
      await waitFor(() => expect(dialog).toHaveTextContent(failure));
      expect(button).toHaveAccessibleName(confirm);
      expect(button).not.toHaveAttribute("aria-busy");
      expect(button).toHaveFocus();
    },
  );
});

describe("Profile: Cancel while a draft is being deleted", () => {
  it("closes at once and keeps the browser copy when the delete then fails", async () => {
    let answer: (_response: Response) => void = () => {};
    replies[DELETE_DRAFT] = () =>
      new Promise<Response>((resolve) => {
        answer = resolve;
      });
    localStorage.setItem(
      "create-flow-anonymous",
      '{"title":"Mill Lane Tenants"}',
    );
    const user = await openProfile();
    await user.click(cardButton("Mill Lane Tenants", /^Delete\b/));
    const dialog = screen.getByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: copy.deleteDraftConfirmCta }),
    );
    await user.click(
      within(dialog).getByRole("button", { name: copy.deleteDraftCancel }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    answer(new Response(JSON.stringify(failed.body), { status: 500 }));
    await waitFor(() => expect(sent(DELETE_DRAFT)).toHaveLength(1));
    expect(draftStorage.getItem("create-flow-anonymous")).toContain(
      "Mill Lane",
    );
  });
});

describe("Profile: deleting a Rule", () => {
  it("names the Rule it is about to delete", async () => {
    const user = await openProfile();
    await user.click(cardButton(RULE.title, /^Delete\b/));

    expect(
      screen.getByRole("dialog", { name: `Delete ${RULE.title}?` }),
    ).toHaveTextContent(copy.deleteRuleModalBody);
    expect(
      screen.queryByText(copy.deleteRuleModalBodyInvited),
    ).not.toBeInTheDocument();
  });

  it("says that invited people get a PDF first", async () => {
    replies["GET /api/rules/me"] = () => ({
      body: { rules: [{ ...RULE, hasInvitedPeople: true }] },
    });
    const user = await openProfile();
    await user.click(cardButton(RULE.title, /^Delete\b/));

    expect(
      screen.getByText(copy.deleteRuleModalBodyInvited),
    ).toBeInTheDocument();
  });

  it("says inside the dialog that it failed and leaves focus on the pressed button", async () => {
    replies["DELETE /api/rules/r1"] = () => failed;
    const user = await openProfile();
    await user.click(cardButton(RULE.title, /^Delete\b/));
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: copy.deleteRuleConfirmCta,
      }),
    );

    const dialog = await screen.findByRole("dialog");
    await waitFor(() =>
      expect(dialog).toHaveTextContent(copy.deleteRuleFailed),
    );
    const confirm = within(dialog).getByRole("button", {
      name: copy.deleteRuleConfirmCta,
    });
    expectTiedTo(confirm, copy.deleteRuleFailed);
    expect(document.activeElement).toBe(confirm);
  });

  it("lets Cancel close the dialog while the delete is still running", async () => {
    let answer: (_response: Response) => void = () => {};
    replies["DELETE /api/rules/r1"] = () =>
      new Promise<Response>((resolve) => {
        answer = resolve;
      });
    const user = await openProfile();
    await user.click(cardButton(RULE.title, /^Delete\b/));
    const dialog = screen.getByRole("dialog");
    await user.click(
      within(dialog).getByRole("button", { name: copy.deleteRuleConfirmCta }),
    );
    await user.click(
      within(dialog).getByRole("button", { name: copy.deleteRuleCancel }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    answer(new Response(JSON.stringify(failed.body), { status: 500 }));
    await waitFor(() => expect(sent("DELETE /api/rules/r1")).toHaveLength(1));
    expect(screen.queryByText(copy.deleteRuleFailed)).not.toBeInTheDocument();
  });

  it.each([true, false])(
    "says once which Rule is gone, names invited people only if there were some (%s), and keeps focus",
    async (invitedPeople) => {
      replies["DELETE /api/rules/r1"] = () => {
        replies["GET /api/rules/me"] = () => ({ body: { rules: [] } });
        return { body: { ok: true, invitedPeople } };
      };
      const user = await openProfile();
      await user.click(cardButton(RULE.title, /^Delete\b/));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", {
          name: copy.deleteRuleConfirmCta,
        }),
      );

      expect(await screen.findByText(NEW.ruleDeleted)).toBeInTheDocument();
      expect(screen.queryAllByText(NEW.ruleDeletedBody)).toHaveLength(
        invitedPeople ? 1 : 0,
      );
      expect(liveRegionsSaying(NEW.ruleDeleted)).toHaveLength(1);
      await waitFor(() =>
        expect(document.activeElement).not.toBe(document.body),
      );
    },
  );

  it("keeps the words for a returning person on the next visit", async () => {
    replies["GET /api/drafts/me"] = () => ({ body: { draft: null } });
    replies["DELETE /api/rules/r1"] = () => {
      replies["GET /api/rules/me"] = () => ({ body: { rules: [] } });
      return { body: { ok: true, invitedPeople: false } };
    };
    const user = await openProfile();
    await user.click(cardButton(RULE.title, /^Delete\b/));
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: copy.deleteRuleConfirmCta,
      }),
    );
    expect(
      await screen.findByText(copy.emptyCardTitleReturn),
    ).toBeInTheDocument();
    cleanup();

    renderWithProviders(<ProfilePageClient />);
    expect(
      await screen.findByText(copy.emptyCardTitleReturn),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 1, name: copy.welcomeTitleReturn }),
    ).toBeInTheDocument();
  });
});

describe("Profile: New email", () => {
  async function openChangeEmail() {
    const user = await openProfile();
    await user.click(
      screen.getByRole("button", { name: copy.optionChangeEmail }),
    );
    const field = within(screen.getByRole("dialog")).getByRole("textbox", {
      name: copy.emailChangeNewEmailLabel,
    });
    return { user, field };
  }

  it("starts empty, with no hint and a way back to Profile", async () => {
    const { user, field } = await openChangeEmail();
    expect(field).toHaveValue("");
    expect(field).not.toHaveAccessibleDescription();
    const dialog = screen.getByRole("dialog", {
      name: copy.emailChangeModalTitle,
    });
    expect(dialog).toHaveTextContent(copy.emailChangeModalDescription);

    await user.click(
      within(dialog).getByRole("button", { name: copy.emailChangeSentBack }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("sends the link when Enter is pressed in the field", async () => {
    replies["POST /api/user/email-change/request"] = () => ({
      body: { ok: true },
    });
    const { user, field } = await openChangeEmail();
    await user.clear(field);
    await user.type(field, "ana.new@example.org{Enter}");

    await waitFor(() =>
      expect(sent("POST /api/user/email-change/request")).toEqual([
        {
          key: "POST /api/user/email-change/request",
          body: { newEmail: "ana.new@example.org" },
        },
      ]),
    );
    const dialog = await screen.findByRole("dialog", {
      name: NEW.sentTitle,
    });
    expect(dialog).toHaveTextContent(NEW.sentBody);
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it("shows the field's error for an address that cannot work, and sends nothing", async () => {
    const { user, field } = await openChangeEmail();
    await user.clear(field);
    await user.type(field, "ana.new{Enter}");

    await waitFor(() => expect(field).toBeInvalid());
    expectTiedTo(field, "@");
    expect(sent("POST /api/user/email-change/request")).toHaveLength(0);
  });

  it("puts a refused address under the field, once, and keeps what was typed", async () => {
    const taken = copy.emailChangeInUse;
    replies["POST /api/user/email-change/request"] = () => ({
      status: 400,
      body: {
        error: { code: "validation_error", message: "The server's own words." },
        details: { field: "newEmail" },
      },
    });
    const { user, field } = await openChangeEmail();
    await user.clear(field);
    await user.type(field, "bo@example.org");
    await user.click(
      screen.getByRole("button", { name: copy.emailChangeSubmit }),
    );

    await waitFor(() => expect(screen.getAllByText(taken)).toHaveLength(1));
    expect(screen.getByRole("dialog")).toHaveTextContent(taken);
    expectTiedTo(field, taken);
    expect(field).toHaveValue("bo@example.org");
  });
});

describe("Profile: New email, waiting and closing", () => {
  it("says Sending on the button while the link is sent, and keeps focus there", async () => {
    let answer = () => {};
    replies["POST /api/user/email-change/request"] = () =>
      new Promise((resolve) => {
        answer = () => resolve(Response.json({ ok: true }));
      });
    const { user } = await openAndType("bo@example.org");
    const button = screen.getByRole("button", { name: copy.emailChangeSubmit });
    await user.click(button);

    expect(button).toHaveAttribute("aria-busy", "true");
    await waitFor(() => expect(button).toHaveAccessibleName("Sending"));
    await user.click(button);
    expect(sent("POST /api/user/email-change/request")).toHaveLength(1);

    answer();
    await waitFor(() =>
      expect(button).toHaveAccessibleName(copy.emailChangeConfirmationClose),
    );
    expect(button).toHaveFocus();
  });

  async function openAndType(address: string) {
    const user = await openProfile();
    await user.click(
      screen.getByRole("button", { name: copy.optionChangeEmail }),
    );
    const field = within(screen.getByRole("dialog")).getByRole("textbox", {
      name: copy.emailChangeNewEmailLabel,
    });
    await user.clear(field);
    if (address) await user.type(field, address);
    return { user, field };
  }

  it("shows the field's error when Enter is pressed with nothing typed", async () => {
    const { user, field } = await openAndType("");
    await user.type(field, "{Enter}");
    await waitFor(() => expect(field).toBeInvalid());
    expect(sent("POST /api/user/email-change/request")).toHaveLength(0);
  });

  it.each([
    {
      name: "to wait when links are asked for too fast",
      reply: {
        status: 429,
        body: {
          error: { code: "rate_limited", message: "Too many requests" },
          details: { retryAfterMs: 45_000 },
        },
      },
      words: copy.emailChangeRateLimited,
    },
    {
      name: "that the login has ended",
      reply: {
        status: 401,
        body: { error: { code: "unauthorized", message: "Unauthorized" } },
      },
      words: copy.emailChangeLoggedOut,
    },
    {
      name: "how an address looks when the server cannot read it",
      reply: {
        status: 400,
        body: {
          error: { code: "validation_error", message: "Invalid email" },
          details: { formErrors: [], fieldErrors: { newEmail: ["Invalid"] } },
        },
      },
      words: messages.pages.login.errors.emailInvalid,
    },
    {
      name: "that the link was not sent, without the server's own words",
      reply: failed,
      words: messages.pages.login.errors.sendFailed,
    },
  ])("says under the field $name", async ({ reply, words }) => {
    replies["POST /api/user/email-change/request"] = () => reply;
    const { user, field } = await openAndType("ana.new@example.org");
    await user.type(field, "{Enter}");

    await waitFor(() => expectTiedTo(field, words));
    expect(screen.getAllByText(words)).toHaveLength(1);
    expect(document.body).not.toHaveTextContent("ECONNREFUSED");
    expect(field).toHaveValue("ana.new@example.org");
    expect(screen.getByRole("dialog").contains(document.activeElement)).toBe(
      true,
    );
  });

  it("starts empty again after a failure and a close", async () => {
    replies["POST /api/user/email-change/request"] = () => failed;
    const { user, field } = await openAndType("ana.new@example.org");
    await user.type(field, "{Enter}");
    await screen.findByText(messages.pages.login.errors.sendFailed);
    await user.clear(field);
    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    await user.click(
      screen.getByRole("button", { name: copy.optionChangeEmail }),
    );
    expect(
      within(screen.getByRole("dialog")).getByRole("textbox", {
        name: copy.emailChangeNewEmailLabel,
      }),
    ).toHaveValue("");
    expect(
      screen.queryByText(messages.pages.login.errors.sendFailed),
    ).not.toBeInTheDocument();
  });
});

describe("Profile: New email, when another account is logged in", () => {
  const REQUEST = "POST /api/user/email-change/request";
  const refused = {
    status: 409,
    body: { error: { code: "other_account", message: "The server's words." } },
  };
  const other = {
    user: { id: "u2", email: "ro@example.org" },
    rule: { ...RULE, id: "r2", title: "Tool Shed" },
  };

  async function askWhileLoginIs(session: () => Reply) {
    const user = await openProfile();
    await user.click(
      screen.getByRole("button", { name: copy.optionChangeEmail }),
    );
    replies[REQUEST] = () => {
      replies["GET /api/auth/session"] = session;
      return refused;
    };
    await user.type(
      within(screen.getByRole("dialog")).getByRole("textbox"),
      "ana.new@example.org{Enter}",
    );
    await waitFor(() => expect(sent(REQUEST)).toHaveLength(1));
    return user;
  }

  it("shows that account and says its email was not changed", async () => {
    replies["GET /api/rules/me"] = () => ({
      body: { rules: [sent(REQUEST).length ? other.rule : RULE] },
    });
    const user = await askWhileLoginIs(() => ({ body: { user: other.user } }));

    expect(await screen.findAllByText("Tool Shed")).not.toHaveLength(0);
    expect(await screen.findByText(copy.emailChangeOther)).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText(RULE.title)).not.toBeInTheDocument();
    expect(sent(REQUEST)).toHaveLength(1);

    replies[REQUEST] = () => ({ body: { ok: true } });
    await user.click(
      screen.getByRole("button", { name: copy.optionChangeEmail }),
    );
    expect(screen.queryByText(copy.emailChangeOther)).not.toBeInTheDocument();
    await user.type(
      within(screen.getByRole("dialog")).getByRole("textbox"),
      "ro.new@example.org{Enter}",
    );
    await screen.findByRole("dialog", { name: NEW.sentTitle });
    expect(shownAccounts(REQUEST)).toEqual(["u1", "u2"]);
  });

  it("shows only that Profile could not be loaded when the login cannot be read", async () => {
    await askWhileLoginIs(() => failed);
    expect(
      await screen.findByText(copy.profileLoadFailedTitle),
    ).toBeInTheDocument();
    expect(screen.queryByText(copy.emailChangeOther)).not.toBeInTheDocument();
    expect(screen.queryByText(RULE.title)).not.toBeInTheDocument();
  });

  it("asks for a login when there is none any more", async () => {
    await askWhileLoginIs(() => ({ body: { user: null } }));
    expect(await screen.findByText(copy.signInPrompt)).toBeInTheDocument();
    expect(screen.queryByText(copy.emailChangeOther)).not.toBeInTheDocument();
  });

  it("says to try again when the same account is back", async () => {
    await askWhileLoginIs(() => ({ body: { user: OWNER } }));
    expect(await screen.findByText(copy.actionError)).toBeInTheDocument();
    expect(screen.queryByText(copy.emailChangeOther)).not.toBeInTheDocument();
    expect(screen.getAllByText(RULE.title)).not.toHaveLength(0);
  });
});

describe("Profile: New email, once the link is sent", () => {
  const REQUEST = "POST /api/user/email-change/request";
  const again = () =>
    screen.getByRole("button", { name: messages.pages.login.sendAgain });

  async function sendLink() {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    replies[REQUEST] = () => ({ body: { ok: true } });
    await openProfile();
    await user.click(
      screen.getByRole("button", { name: copy.optionChangeEmail }),
    );
    await user.type(
      within(screen.getByRole("dialog")).getByRole("textbox"),
      "ana.new@example.org{Enter}",
    );
    await screen.findByRole("dialog", { name: NEW.sentTitle });
    return user;
  }

  afterEach(() => vi.useRealTimers());

  it("sends another link after a minute, and not before", async () => {
    const user = await sendLink();
    expect(again()).toHaveAttribute("aria-disabled", "true");
    await user.click(again());
    expect(sent(REQUEST)).toHaveLength(1);

    act(() => vi.advanceTimersByTime(60_000));
    expect(again()).toHaveAttribute("aria-disabled", "false");
    await user.click(again());
    await waitFor(() => expect(sent(REQUEST)).toHaveLength(2));
    expect(sent(REQUEST)[1].body).toEqual({ newEmail: "ana.new@example.org" });
    await waitFor(() =>
      expect(again()).toHaveAttribute("aria-disabled", "true"),
    );
  });

  it("brings the field back, filled in and focused, when that fails", async () => {
    const user = await sendLink();
    act(() => vi.advanceTimersByTime(60_000));
    replies[REQUEST] = () => failed;
    await user.click(again());

    const field = await within(screen.getByRole("dialog")).findByRole(
      "textbox",
    );
    expectTiedTo(field, messages.pages.login.errors.sendFailed);
    expect(field).toHaveValue("ana.new@example.org");
    expect(field).toHaveFocus();
  });

  it.each([
    { button: "Back to Profile", name: copy.emailChangeSentBack },
    { button: "Close", name: copy.emailChangeConfirmationClose },
  ])("$button closes it and sends nothing more", async ({ name }) => {
    const user = await sendLink();
    // The Close in the corner has the same name; the last is in the footer.
    await user.click(screen.getAllByRole("button", { name }).at(-1)!);
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    expect(sent(REQUEST)).toHaveLength(1);
  });
});

describe("Profile: deleting the account", () => {
  it.each([
    [401, copy.deleteAccountFailed],
    [500, copy.deleteAccountUnconfirmed],
  ])(
    "ties a %i to the pressed button and keeps the dialog open",
    async (status, words) => {
      replies["DELETE /api/user/me"] = () => ({ ...failed, status });
      const user = await openProfile();
      await user.click(
        screen.getByRole("button", { name: copy.deleteAccount }),
      );
      const dialog = screen.getByRole("dialog");
      await user.click(within(dialog).getByRole("checkbox"));
      const confirm = within(dialog).getByRole("button", {
        name: messages.modals.deleteAccount.confirm,
      });
      await user.click(confirm);

      await waitFor(() => expect(dialog).toHaveTextContent(words));
      expectTiedTo(confirm, words);
      expect(document.activeElement).toBe(confirm);
    },
  );
});

describe("Profile: names", () => {
  it("lists drafts beside finished Rules before an account is deleted, each with its status", async () => {
    const user = await openProfile();
    await user.click(screen.getByRole("button", { name: copy.deleteAccount }));
    const dialog = screen.getByRole("dialog");
    const rows = within(dialog).getAllByRole("listitem");
    expect(rows).toHaveLength(2);
    expect(dialog).toHaveTextContent(/Mill Lane Tenants.*Draft/);
    expect(dialog).toHaveTextContent(/Oak Street Garden.*Finished/);
    expect(
      within(dialog).getByRole("button", { name: NEW.exportPdfNamed }),
    ).toBeInTheDocument();
  });
});

describe("Profile: exports before the account is deleted", () => {
  const exportButton = (title: string) =>
    messages.modals.deleteAccount.exportMarkdownNamed.replace(
      "{{title}}",
      title,
    );
  let files: Array<{ name: string; blob: Blob }>;
  let click: { mockRestore: () => void };

  beforeEach(() => {
    files = [];
    let latest: Blob;
    URL.createObjectURL = vi.fn((blob: Blob) => {
      latest = blob;
      return "blob:test";
    }) as typeof URL.createObjectURL;
    URL.revokeObjectURL = vi.fn();
    click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function (this: HTMLAnchorElement) {
        files.push({ name: this.download, blob: latest });
      });
  });

  afterEach(() => {
    click.mockRestore();
    Reflect.deleteProperty(URL, "createObjectURL");
    Reflect.deleteProperty(URL, "revokeObjectURL");
  });

  function read(blob: Blob): Promise<string> {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.readAsText(blob);
    });
  }

  async function openDialog() {
    const user = await openProfile();
    await user.click(screen.getByRole("button", { name: copy.deleteAccount }));
    return { user, dialog: screen.getByRole("dialog") };
  }

  it.each([
    ["a draft with a name", "Mill Lane Tenants", "Mill Lane Tenants"],
    ["a draft with no name yet", undefined, copy.draftHeading],
  ])(
    "saves %s without asking the server for a Rule",
    async (_, title, shown) => {
      replies["GET /api/drafts/me"] = () => ({
        body: { draft: { payload: { title }, updatedAt: RULE.updatedAt } },
      });
      const { user, dialog } = await openDialog();
      await user.click(
        within(dialog).getByRole("button", { name: exportButton(shown) }),
      );
      await waitFor(() => expect(files).toHaveLength(1));
      expect(await read(files[0].blob)).toContain(shown);
      expect(calls.map((call) => call.key)).not.toContain(
        "GET /api/rules/draft",
      );
    },
  );

  it("says inside the dialog that an export failed", async () => {
    replies["GET /api/rules/r1"] = () => failed;
    const { user, dialog } = await openDialog();
    await user.click(
      within(dialog).getByRole("button", { name: exportButton(RULE.title) }),
    );
    await waitFor(() => expect(dialog).toHaveTextContent(copy.actionError));
    expect(files).toHaveLength(0);
    expect(screen.getAllByText(copy.actionError)).toHaveLength(1);
  });
});

describe("Profile applies only to the account it shows", () => {
  const CLAIMS = "POST /api/auth/guest-claims";
  const READ_DRAFT = "GET /api/drafts/me";
  const refused = {
    status: 409,
    body: { error: { code: "other_account", message: "The server's words." } },
  };
  const other = {
    user: { id: "u2", email: "ro@example.org" },
    rule: { ...RULE, id: "r2", title: "Tool Shed" },
    draft: { payload: { title: "Pine Row" }, updatedAt: DRAFT.updatedAt },
  };

  /** From now on the login is the other account's. */
  function otherLogsIn() {
    replies["GET /api/auth/session"] = () => ({ body: { user: other.user } });
    replies["GET /api/rules/me"] = () => ({ body: { rules: [other.rule] } });
    replies[READ_DRAFT] = () =>
      shownAccounts(READ_DRAFT).at(-1) === other.user.id
        ? { body: { draft: other.draft } }
        : refused;
    replies[DELETE_DRAFT] = () => refused;
    replies["PUT /api/drafts/me"] = () => refused;
    replies["PUT /api/auth/guest-claims"] = () => refused;
    replies[CLAIMS] = () => refused;
  }

  async function expectOtherAccountShown(words: string) {
    expect(await screen.findByText(words)).toBeInTheDocument();
    expect(screen.getAllByText("Tool Shed")).not.toHaveLength(0);
    expect(screen.getAllByText("Pine Row")).not.toHaveLength(0);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText(RULE.title)).not.toBeInTheDocument();
    expect(screen.queryByText("Mill Lane Tenants")).not.toBeInTheDocument();
  }

  it("shows that account and says its draft was not deleted", async () => {
    localStorage.setItem(
      "create-flow-anonymous",
      '{"title":"Mill Lane Tenants"}',
    );
    const user = await openProfile();
    await user.click(cardButton("Mill Lane Tenants", /^Delete\b/));
    otherLogsIn();
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: copy.deleteDraftConfirmCta,
      }),
    );

    await expectOtherAccountShown(copy.deleteDraftOther);
    expect(shownAccounts(DELETE_DRAFT)).toEqual([OWNER.id]);
    expect(
      localStorage.getItem("create-flow-anonymous" + ownCopy(OWNER.id)),
    ).not.toBeNull();
  });

  it("shows that account instead of opening the draft", async () => {
    const user = await openProfile();
    otherLogsIn();
    await user.click(cardButton("Mill Lane Tenants", /^Continue\b/));

    await expectOtherAccountShown(copy.accountOther);
    expect(router.push).not.toHaveBeenCalled();
    expect(draftStorage.getItem("create-flow-anonymous")).toBeNull();
  });

  it.each([copy.guestClaimsAttach, copy.guestClaimsDecline])(
    "shows that account after %s",
    async (name) => {
      replies["GET /api/auth/session"] = () => ({
        body: {
          user: OWNER,
          pendingGuestRules: [{ id: "r9", title: "Garden norms" }],
        },
      });
      const user = await openProfile();
      const button = await screen.findByRole("button", { name });
      otherLogsIn();
      await user.click(button);

      await expectOtherAccountShown(copy.accountOther);
      expect(shownAccounts(CLAIMS)).toEqual([OWNER.id]);
    },
  );

  describe("on Log out", () => {
    const LOG_OUT = "POST /api/auth/logout";
    const DRAFT_KEY = "create-flow-anonymous";
    const nobody = () => ({ body: { user: null } });
    const lost = () => Promise.reject<Response>(new TypeError("offline"));

    const every = {
      [DRAFT_KEY]: "Fern Street",
      [DRAFT_KEY + ownCopy(OWNER.id)]: "Mill Lane",
      [DRAFT_KEY + ownCopy(other.user.id)]: "Pine Row",
    };

    /** Both accounts have a draft here, and one was made with nobody logged in. */
    async function openWithBothDrafts(shareOwner = OWNER.email) {
      const user = await openProfile();
      for (const [key, title] of Object.entries(every)) {
        localStorage.setItem(key, JSON.stringify({ title }));
      }
      keepShare(RULE.id, shareOwner, {
        invite: "sam@example.org",
        question: null,
        communityAgreed: true,
        removing: null,
      });
      sessionStorage.setItem(CREATE_FLOW_LAST_PUBLISHED_KEY, "{}");
      return user;
    }

    const draftsLeft = () =>
      Object.fromEntries(
        Object.keys(localStorage)
          .filter((key) => key.startsWith(DRAFT_KEY))
          .map((key) => [key, JSON.parse(localStorage.getItem(key)!).title]),
      );
    const logOut = (user: Awaited<ReturnType<typeof openProfile>>) =>
      user.click(screen.getByRole("button", { name: copy.optionLogout }));
    /** The account has room for one draft, so Log out asks about the second. */
    async function logOutAnyway(user: Awaited<ReturnType<typeof openProfile>>) {
      await logOut(user);
      await user.click(
        within(await screen.findByRole("dialog")).getByRole("button", {
          name: draftQuestion.logOut.proceed,
        }),
      );
    }

    it("clears its own drafts and leaves the other account's", async () => {
      replies[LOG_OUT] = () => ({ body: { ok: true } });
      const user = await openWithBothDrafts();
      await logOutAnyway(user);

      await screen.findByText(copy.signInPrompt);
      expect(shownAccounts(LOG_OUT)).toEqual([OWNER.id]);
      expect(draftsLeft()).toEqual({
        [DRAFT_KEY + ownCopy(other.user.id)]: "Pine Row",
      });
      expect(lastAccountId()).toBeNull();
      expect(takeKeptShare(RULE.id, OWNER.email)).toBeNull();
      expect(sessionStorage.getItem(CREATE_FLOW_LAST_PUBLISHED_KEY)).toBeNull();
    });

    it.each([
      ["is refused", () => refused],
      ["has no answer", lost],
    ])("shows the other account when it %s", async (_how, answer) => {
      const user = await openWithBothDrafts(other.user.email);
      otherLogsIn();
      replies[LOG_OUT] = answer;
      await logOut(user);

      await expectOtherAccountShown(copy.accountOther);
      expect(shownAccounts(LOG_OUT)).toEqual([OWNER.id]);
      // The one made with nobody logged in goes on in the account that logs in.
      expect(draftsLeft()).toEqual({
        [DRAFT_KEY + ownCopy(OWNER.id)]: "Mill Lane",
        [DRAFT_KEY + ownCopy(other.user.id)]: "Pine Row",
        [DRAFT_KEY + nextCopy(other.user.id)]: "Fern Street",
      });
      expect(lastAccountId()).toBe(other.user.id);
      expect(takeKeptShare(RULE.id, other.user.email)).not.toBeNull();
    });

    it.each([
      ["has no answer", lost],
      ["is answered", () => ({ body: { ok: true } })],
    ])(
      "keeps every draft when it %s and another account was here last",
      async (_how, answer) => {
        const user = await openWithBothDrafts(other.user.email);
        rememberLastAccount(other.user);
        replies["GET /api/auth/session"] = nobody;
        replies[LOG_OUT] = answer;
        await logOut(user);

        await screen.findByText(copy.signInPrompt);
        expect(draftsLeft()).toEqual(every);
        expect(lastAccountId()).toBe(other.user.id);
        expect(takeKeptShare(RULE.id, other.user.email)).not.toBeNull();
        expect(
          sessionStorage.getItem(CREATE_FLOW_LAST_PUBLISHED_KEY),
        ).toBeNull();
      },
    );

    it.each([
      ["the same account is still logged in", { body: { user: OWNER } }],
      ["the login cannot be read", failed],
    ])("says it failed when %s", async (_who, session) => {
      const user = await openWithBothDrafts();
      replies["GET /api/auth/session"] = () => session;
      replies[LOG_OUT] = lost;
      await logOutAnyway(user);

      expect(await screen.findByText(copy.actionError)).toBeInTheDocument();
      expect(screen.getAllByText(RULE.title)).not.toHaveLength(0);
      expect(draftsLeft()).toEqual(every);
      expect(takeKeptShare(RULE.id, OWNER.email)).not.toBeNull();
    });
  });

  it("deletes a draft without an answer by the version on its card", async () => {
    replies[READ_DRAFT] = () => ({
      body: { draft: { payload: {}, updatedAt: DRAFT.updatedAt } },
    });
    const user = await openProfile();
    await user.click(cardButton(copy.draftHeading, /^Delete\b/));
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: copy.deleteDraftConfirmCta,
      }),
    );
    await waitFor(() => expect(sent(DELETE_DRAFT)).toHaveLength(1));
  });
});

describe("Profile: nobody logged in", () => {
  const LOGIN = messages.pages.login.title;

  it("opens the login with the invited address, and keeps it nowhere", async () => {
    replies["GET /api/auth/session"] = () => ({
      body: { user: null, invitedEmail: "ro@example.org" },
    });
    renderWithProviders(<ProfilePageClient />);
    const dialog = await screen.findByRole("dialog", { name: LOGIN });
    expect(within(dialog).getByRole("textbox")).toHaveValue("ro@example.org");
    expect(calls.map((call) => call.key)).not.toContain("GET /api/rules/me");
    expect(calls.map((call) => call.key)).not.toContain("GET /api/drafts/me");
    expect(JSON.stringify([{ ...localStorage }, { ...sessionStorage }])).not
      .toContain("ro@example.org");

    await userEvent.click(
      within(dialog).getByRole("button", {
        name: messages.pages.login.sendMagicLink,
      }),
    );
    await waitFor(() =>
      expect(sent("POST /api/auth/magic-link/request")[0]?.body).toMatchObject({
        email: "ro@example.org",
        next: expect.stringMatching(/^\/profile/),
      }),
    );
  });

  it("waits for a press when no invitation was opened here", async () => {
    replies["GET /api/auth/session"] = () => ({ body: { user: null } });
    renderWithProviders(<ProfilePageClient />);
    const logIn = await screen.findByRole("button", {
      name: copy.signInCta,
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await userEvent.click(logIn);
    expect(
      within(await screen.findByRole("dialog", { name: LOGIN })).getByRole(
        "textbox",
      ),
    ).toHaveValue("");
  });
});
