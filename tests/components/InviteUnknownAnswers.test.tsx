import { useEffect, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import type { CreateFlowState } from "../../app/(app)/create/types";
import { useCreateFlowFinalize } from "../../app/(app)/create/hooks/useCreateFlowFinalize";
import { PublishedStakeholdersManagePanel } from "../../app/(app)/create/screens/select/PublishedStakeholdersManagePanel";
import Share from "../../app/components/modals/Share";
import {
  act,
  cleanup,
  fireEvent,
  renderWithProviders as render,
  screen,
} from "../utils/test-utils";
import { ruleIsUnchanged } from "../utils/ruleSaveCheck";

/**
 * The page against a stand-in server that keeps rows and counts mails as the
 * real routes do, but whose answers can be late, cut off or missing.
 */

vi.mock("../../lib/create/buildPublishPayload", () => ({
  buildPublishPayload: vi.fn(() => ({
    ok: true as const,
    title: "Juniper Street Food Share",
    summary: "A shared pantry",
    document: {},
  })),
}));

vi.mock("../../lib/create/flushPendingCommunityAvatar", () => ({
  stateWithPendingCommunityAvatar: vi.fn(async (state: CreateFlowState) => ({
    ok: true as const,
    state,
  })),
}));

type Row = { id: string; email: string; status: "sending" | "pending" };
type Fault =
  /** The request gets there, the answer is lost. */
  | "lostAnswer"
  /** The request gets there, no answer ever comes. */
  | "neverAnswers"
  /** The headers come, the rest never does. */
  | "neverEnds"
  /** The request itself never gets there. */
  | "neverArrives";

const OWNER = { id: "user-1", email: "owner@example.org" };
const RULE = {
  id: "rule-1",
  title: "Juniper Street Food Share",
  summary: "A shared pantry",
  createdAt: "2026-12-24T10:00:00.000Z",
};

function startServer() {
  const server = {
    saved: false,
    rows: [] as Row[],
    mailsTo: [] as string[],
    requests: [] as string[],
    mailTakesMs: {} as Record<string, number>,
    refusesMailTo: new Set<string>(),
    faults: {} as Record<string, Fault[]>,
  };
  let made = 0;

  const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
    });

  /** A row, then its mail. A refused mail takes the row along. */
  function invite(email: string): Promise<boolean> {
    made += 1;
    const row: Row = { id: `s-${made}`, email, status: "sending" };
    server.rows.push(row);
    return new Promise((resolve) => {
      setTimeout(() => {
        const refused = server.refusesMailTo.has(email);
        if (refused) server.rows = server.rows.filter((r) => r !== row);
        else {
          server.mailsTo.push(email);
          row.status = "pending";
        }
        resolve(!refused);
      }, server.mailTakesMs[email] ?? 0);
    });
  }

  async function answer(
    method: string,
    path: string,
    body: { email?: string; stakeholderEmails?: string[] },
  ): Promise<Response> {
    if (path === "/api/drafts/me") return json({ ok: true });
    if (path === "/api/rules") {
      if (server.saved) return json({ rule: RULE, alreadySaved: true });
      server.saved = true;
      const emails = body.stakeholderEmails ?? [];
      const went = await Promise.all(emails.map(invite));
      const failedEmails = emails.filter((_, i) => !went[i]);
      return json({
        rule: RULE,
        ...(failedEmails.length > 0 ? { failedEmails } : {}),
      });
    }
    if (path === `/api/rules/${RULE.id}`) {
      return method === "PATCH"
        ? json({ rule: RULE })
        : json({ rule: { ...RULE, document: {} }, viewerIsOwner: true });
    }
    if (path === `/api/rules/${RULE.id}/share`) {
      return json({ share: shareSettings(server.rows) });
    }
    if (path === `/api/rules/${RULE.id}/stakeholders`) {
      if (method === "GET") {
        return json({
          stakeholders: server.rows.map((row) => ({
            ...row,
            invitedAt: RULE.createdAt,
            acceptedAt: null,
          })),
        });
      }
      const email = body.email ?? "";
      if (server.rows.some((row) => row.email === email)) {
        return json(
          {
            error: {
              code: "conflict",
              message: "That email is already on the list.",
            },
          },
          409,
        );
      }
      return (await invite(email))
        ? json({ stakeholder: null }, 201)
        : json(
            { error: { code: "mail_failed", message: "Not sent" } },
            502,
          );
    }
    throw new Error(`Unexpected request: ${method} ${path}`);
  }

  function abortOf(signal: AbortSignal | null | undefined): Promise<never> {
    return new Promise((_, reject) => {
      signal?.addEventListener("abort", () =>
        reject(new DOMException("Aborted", "AbortError")),
      );
    });
  }

  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: string, init: RequestInit = {}) => {
      const method = init.method ?? "GET";
      const request = `${method} ${input}`;
      server.requests.push(request);
      const fault = server.faults[request]?.shift();
      if (fault === "neverArrives") return abortOf(init.signal);
      const work = answer(
        method,
        input,
        init.body ? JSON.parse(String(init.body)) : {},
      );
      if (fault === "neverAnswers") return abortOf(init.signal);
      if (fault === "neverEnds") {
        await work;
        return new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(new TextEncoder().encode('{"rule":'));
              abortOf(init.signal).catch((err) => controller.error(err));
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (fault === "lostAnswer") {
        await work;
        throw new TypeError("Failed to fetch");
      }
      return Promise.race([work, abortOf(init.signal)]);
    }),
  );
  return server;
}

function shareSettings(rows: Row[]) {
  return {
    visibility: "private" as const,
    shareSlug: null,
    shareUrl: "https://communityrule.info/rules/rule-1",
    shareUrlDisplay: null,
    title: RULE.title,
    ownerEmail: OWNER.email,
    ownerInitials: "O",
    readers: rows.map((row) => ({
      id: row.id,
      email: row.email,
      initials: "P",
      role: "reader" as const,
      ...(row.status === "sending" ? { invite: "sending" as const } : {}),
    })),
    copyEnabled: true,
  };
}

/** Enough for one request, its mail and the first two looks at the list. */
const SOON = 5_000;
const passTime = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

const ADD = `POST /api/rules/${RULE.id}/stakeholders`;
const LIST = `GET /api/rules/${RULE.id}/stakeholders`;
const FINISH = "POST /api/rules";
const UNANSWERED =
  "We did not get a response, so this may already be saved. Your answers are still here. Check your connection and try again.";
const STILL_SENDING =
  "Your Rule is saved. Some invitations are still being sent. Try again in a minute to see if they all went out.";

let server: ReturnType<typeof startServer>;

beforeEach(() => {
  vi.useFakeTimers();
  sessionStorage.clear();
  server = startServer();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("Finish, when the server's answer is late or missing", () => {
  const push = vi.fn();
  const keepDraft = vi.fn<(_state: CreateFlowState) => void>();
  const draft = () => keepDraft.mock.lastCall![0];

  function InvitePage({ start }: { start: CreateFlowState }) {
    const [state, setState] = useState(start);
    useEffect(() => keepDraft(state), [state]);
    const finish = useCreateFlowFinalize({
      checkBeforeSave: ruleIsUnchanged,
      state,
      router: { push },
      openLogin: vi.fn(),
      updateState: (patch) => setState((now) => ({ ...now, ...patch })),
      loginReturnPath: "/create/confirm-stakeholders",
      sessionUser: OWNER,
    });
    return (
      <>
        <p role="alert">
          {finish.publishBannerTitle} {finish.publishBannerMessage}
        </p>
        <button
          disabled={finish.isPublishing}
          onClick={() => void finish.finalize({ skipInvites: false })}
        >
          Send invitations
        </button>
        <button
          disabled={finish.isPublishing}
          onClick={() => void finish.finalize({ skipInvites: true })}
        >
          Finish without inviting
        </button>
      </>
    );
  }

  const people = ["rosa@example.org", "dev@example.org", "ana@example.org"];

  function openPage(start: Partial<CreateFlowState> = {}) {
    push.mockReset();
    render(
      <InvitePage
        start={{ stakeholderEmails: people, ...start } as CreateFlowState}
      />,
    );
  }
  const send = () => screen.getByRole("button", { name: "Send invitations" });
  const skip = () =>
    screen.getByRole("button", { name: "Finish without inviting" });
  const message = () => screen.getByRole("alert").textContent;

  it.each(["neverAnswers", "neverArrives", "neverEnds"] as const)(
    "gives the page back when Finish without inviting %s, and finishes on the next press",
    async (fault) => {
      server.faults[FINISH] = [fault];
      openPage();
      fireEvent.click(skip());
      await passTime(29_000);
      expect(skip()).toBeDisabled();
      await passTime(1_000);

      expect(skip()).toBeEnabled();
      expect(send()).toBeEnabled();
      expect(message()).toContain(UNANSWERED);
      expect(draft().stakeholderEmails).toEqual(people);
      expect(push).not.toHaveBeenCalled();
      expect(server.requests).not.toContain("DELETE /api/drafts/me");

      fireEvent.click(skip());
      await passTime(SOON);
      expect(push).toHaveBeenCalledTimes(1);
      expect(server.mailsTo).toEqual([]);
    },
  );

  it("waits longer than half a minute when people are invited, then gives the page back", async () => {
    const many = Array.from({ length: 300 }, (_, i) => `p${i}@example.org`);
    server.faults[FINISH] = ["neverArrives"];
    openPage({ stakeholderEmails: many });
    fireEvent.click(send());
    await passTime(179_000);
    expect(send()).toBeDisabled();
    await passTime(1_000);
    expect(send()).toBeEnabled();
    expect(message()).toContain(UNANSWERED);
    expect(draft().stakeholderEmails).toEqual(many);
  });

  it("gives the page back again when the retry never answers either", async () => {
    server.faults[FINISH] = ["neverAnswers", "neverAnswers"];
    openPage();
    for (const press of [1, 2]) {
      fireEvent.click(send());
      await passTime(32_000);
      expect(send(), `press ${press}`).toBeEnabled();
      expect(message()).toContain(UNANSWERED);
      expect(draft().stakeholderEmails).toEqual(people);
    }
    fireEvent.click(send());
    await passTime(SOON);
    expect(push).toHaveBeenCalledTimes(1);
    expect([...server.mailsTo].sort()).toEqual([...people].sort());
  });

  it("waits for a send that is still running and names the one that fails late", async () => {
    server.faults[FINISH] = ["neverAnswers"];
    server.mailTakesMs = { "dev@example.org": 40_000 };
    server.refusesMailTo.add("dev@example.org");
    openPage();
    fireEvent.click(send());
    await passTime(32_000);
    expect(send()).toBeEnabled();

    // Dev's first mail is still waiting when the owner presses again.
    fireEvent.click(send());
    await passTime(4_000);
    expect(send()).toBeDisabled();
    expect(push).not.toHaveBeenCalled();
    await passTime(SOON);

    expect(send()).toBeEnabled();
    expect(message()).toContain("Check dev@example.org and send again.");
    expect(draft().failedInviteEmails).toEqual(["dev@example.org"]);
    expect(push).not.toHaveBeenCalled();
    expect(server.mailsTo).toEqual(["rosa@example.org", "ana@example.org"]);

    server.refusesMailTo.clear();
    server.mailTakesMs = {};
    fireEvent.click(send());
    await passTime(SOON);
    expect(push).toHaveBeenCalledTimes(1);
    expect(server.mailsTo).toEqual([
      "rosa@example.org",
      "ana@example.org",
      "dev@example.org",
    ]);
  });

  it("says mails are still going out instead of calling them failed", async () => {
    server.faults[FINISH] = ["neverAnswers"];
    server.mailTakesMs = { "dev@example.org": 120_000 };
    openPage();
    fireEvent.click(send());
    await passTime(32_000);
    fireEvent.click(send());
    await passTime(35_000);

    expect(send()).toBeEnabled();
    expect(message()).toContain(STILL_SENDING);
    expect(draft().failedInviteEmails).toEqual([]);
    expect(push).not.toHaveBeenCalled();

    await passTime(60_000);
    fireEvent.click(send());
    await passTime(SOON);
    expect(push).toHaveBeenCalledTimes(1);
    expect([...server.mailsTo].sort()).toEqual([...people].sort());
  });

  const oneLeft: Partial<CreateFlowState> = {
    stakeholderEmails: ["rosa@example.org"],
    editingPublishedRuleId: RULE.id,
    failedInviteEmails: ["rosa@example.org"],
    inviteAttempt: { emails: ["rosa@example.org"], newRule: true },
  };

  it("settles an add whose answer was lost, without a second mail", async () => {
    server.saved = true;
    server.faults[ADD] = ["lostAnswer"];
    openPage(oneLeft);
    fireEvent.click(send());
    await passTime(SOON);

    expect(push).toHaveBeenCalledTimes(1);
    expect(server.mailsTo).toEqual(["rosa@example.org"]);
    expect(server.requests.some((r) => r.endsWith("/resend"))).toBe(false);
  });

  it("keeps the first link when the list cannot be read either and the owner sends again", async () => {
    server.saved = true;
    server.faults[ADD] = ["lostAnswer"];
    openPage(oneLeft);
    fireEvent.click(send());
    await passTime(1_000);
    server.faults[LIST] = ["lostAnswer", "lostAnswer", "lostAnswer"];
    await passTime(10_000);

    expect(send()).toBeEnabled();
    expect(message()).toContain(
      "Your Rule is saved. Check your connection and try again.",
    );
    expect(draft().failedInviteEmails).toEqual([]);
    const firstRow = server.rows[0]?.id;

    fireEvent.click(send());
    await passTime(SOON);
    expect(push).toHaveBeenCalledTimes(1);
    expect(server.mailsTo).toEqual(["rosa@example.org"]);
    expect(server.rows.map((row) => row.id)).toEqual([firstRow]);
    expect(server.requests.filter((r) => r === ADD)).toHaveLength(1);
    expect(server.requests.some((r) => r.endsWith("/resend"))).toBe(false);
  });
});

describe("Share, when the answer to an invitation is lost", () => {
  function openShare() {
    render(
      <Share
        isOpen
        onClose={vi.fn()}
        ruleId={RULE.id}
        previewSettings={shareSettings([])}
      />,
    );
  }
  const field = () =>
    screen.getByRole("textbox", { name: "Add people by email" });
  const send = () => screen.getByRole("button", { name: "Send invitations" });

  it("finds out that the mail went", async () => {
    server.faults[ADD] = ["lostAnswer"];
    openShare();
    fireEvent.change(field(), { target: { value: "rosa@example.org" } });
    fireEvent.click(send());
    await passTime(SOON);

    expect(screen.getByText("rosa@example.org").closest("li")).toHaveTextContent(
      "Invitation sent",
    );
    expect(field()).toHaveValue("");
    expect(server.mailsTo).toEqual(["rosa@example.org"]);
  });

  it("says no answer came, and the next press shows the first mail as sent", async () => {
    server.faults[ADD] = ["lostAnswer"];
    server.faults[LIST] = ["lostAnswer", "lostAnswer", "lostAnswer"];
    openShare();
    fireEvent.change(field(), { target: { value: "rosa@example.org" } });
    server.faults[`GET /api/rules/${RULE.id}/share`] = ["lostAnswer"];
    fireEvent.click(send());
    await passTime(10_000);
    expect(
      screen.getByText("No answer came back. Try again to see if it was sent."),
    ).toBeInTheDocument();
    expect(field()).toHaveValue("rosa@example.org");

    fireEvent.click(send());
    await passTime(SOON);
    expect(screen.getByText("rosa@example.org").closest("li")).toHaveTextContent(
      "Invitation sent",
    );
    expect(server.mailsTo).toEqual(["rosa@example.org"]);
    expect(server.requests.some((r) => r.endsWith("/resend"))).toBe(false);
  });

  it("names a mail that fails after the answer was given up on", async () => {
    server.faults[ADD] = ["neverAnswers"];
    server.mailTakesMs = { "rosa@example.org": 40_000 };
    server.refusesMailTo.add("rosa@example.org");
    openShare();
    fireEvent.change(field(), { target: { value: "rosa@example.org" } });
    fireEvent.click(send());
    await passTime(45_000);
    expect(
      screen.getByText(
        "The invitation did not send. Check your connection and try again.",
      ),
    ).toBeInTheDocument();
    expect(field()).toHaveValue("rosa@example.org");
    expect(server.mailsTo).toEqual([]);
  });
});

describe("People list, when the answer to an invitation is lost", () => {
  it("finds out that the mail went and does not send it again", async () => {
    server.faults[ADD] = ["lostAnswer"];
    render(<PublishedStakeholdersManagePanel ruleId={RULE.id} />);
    await passTime(0);
    const field = screen.getByLabelText("Add people by email");
    fireEvent.change(field, { target: { value: "rosa@example.org" } });
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    await passTime(SOON);

    expect(screen.getByRole("listitem")).toHaveTextContent("rosa@example.org");
    expect(field).toHaveValue("");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(server.mailsTo).toEqual(["rosa@example.org"]);
    expect(server.requests.filter((r) => r === ADD)).toHaveLength(1);
  });
});
