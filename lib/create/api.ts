import type { CreateFlowState } from "../../app/(app)/create/types";
import type {
  GuestRuleShareSettings,
  RuleShareSettings,
} from "../ruleShareTypes";
import {
  emptyRuleAgreement,
  parseRuleAgreement,
  type RuleAgreement,
} from "../ruleAgreement";
import { isRuleVisibility } from "../ruleVisibility";
import {
  SHOWN_ACCOUNT_HEADER,
  shownAccountHeaders,
} from "../shownAccountHeader";
import type { CommunityPlace } from "./communityPlace";
import type { CopiedNameHit } from "./copiedRuleDocument";
import { noteCopiedRuleId } from "./copiedRuleIds";
import { draftCopyAccount, rememberLastAccount } from "./draftAccount";
import { dropStaleKeptShare, forgetKeptShare } from "./keptShare";
import { migrateLegacyCreateFlowState } from "./migrateLegacyCreateFlowState";
import { ruleLinkAnswer } from "./ruleLinkNews";
import { finishTimeLimitMs } from "./stakeholderLimits";
import { withStartBehindIt } from "./startedRule";
import { timeLimit } from "./timeLimit";

/** A page keeps its buttons locked until these answer. */
const REQUEST_TIMEOUT_MS = 30_000;
/** Tried several times in a row after a finish, with the page still locked. */
const DRAFT_DELETE_TIMEOUT_MS = 10_000;

const jsonHeaders = { "Content-Type": "application/json" };

async function parseJson<T>(response: Response): Promise<T> {
  const data = (await response.json()) as T;
  return data;
}

/** Reads `message` from API error JSON (canonical `{ error: { code, message } }` or legacy `{ error: string }`). */
function readApiErrorMessage(data: unknown): string {
  if (data && typeof data === "object" && "error" in data) {
    const err = (data as { error: unknown }).error;
    if (typeof err === "string") {
      return err;
    }
    if (
      err &&
      typeof err === "object" &&
      "message" in err &&
      typeof (err as { message: unknown }).message === "string"
    ) {
      return (err as { message: string }).message;
    }
  }
  return "Request failed";
}

const DRAFT_SAVE_NETWORK_ERROR =
  "Something went wrong. Check your connection and try again.";

/** A 5xx message names our own setup, so nobody should be shown it. */
function shownErrorMessage(res: Response, data: unknown): string {
  if (res.status >= 500) return DRAFT_SAVE_NETWORK_ERROR;
  const message = readApiErrorMessage(data);
  return message === "Request failed" ? DRAFT_SAVE_NETWORK_ERROR : message;
}

function retryAfterFromResponse(
  res: Response,
  data: unknown,
): number | undefined {
  if (res.status !== 429) return undefined;
  if (data && typeof data === "object" && "details" in data) {
    const d = (data as { details?: unknown }).details;
    if (d && typeof d === "object" && "retryAfterMs" in d) {
      const ms = (d as { retryAfterMs?: unknown }).retryAfterMs;
      if (typeof ms === "number" && ms > 0) return ms;
    }
  }
  const h = res.headers.get("retry-after");
  if (h) {
    const sec = Number.parseInt(h, 10);
    if (!Number.isNaN(sec)) return sec * 1000;
  }
  return undefined;
}

export type PendingGuestRuleForClient = {
  id: string;
  title: string;
};

export async function fetchAuthSession(): Promise<{
  user: { id: string; email: string } | null;
  pendingGuestRules?: PendingGuestRuleForClient[];
  /** Only an opened invitation in this browser. Never store or log it. */
  invitedEmail?: string;
  /** The session could not be read, so `user: null` does not mean logged out. */
  failed?: true;
}> {
  // Before the request, because the hour ends without an answer too.
  dropStaleKeptShare(null);
  try {
    const res = await fetch("/api/auth/session", {
      credentials: "include",
    });
    if (!res.ok) return { user: null, failed: true };
    const session = await parseJson<{
      user: { id: string; email: string } | null;
      pendingGuestRules?: PendingGuestRuleForClient[];
    }>(res);
    dropStaleKeptShare(session.user?.email ?? null);
    if (session.user) rememberLastAccount(session.user);
    return session;
  } catch {
    // The create flow keeps answers in the browser only once this settles.
    return { user: null, failed: true };
  }
}

export async function respondToPendingGuestClaims(
  action: "attach" | "decline",
  userId?: string,
): Promise<
  | { ok: true; claimed: number }
  | {
      ok: false;
      /** The account named in the request is not the one logged in. */
      isOtherAccount?: boolean;
    }
> {
  try {
    const res = await fetch("/api/auth/guest-claims", {
      method: "POST",
      credentials: "include",
      headers: { ...jsonHeaders, ...shownAccountHeaders(userId) },
      body: JSON.stringify({ action }),
    });
    if (!res.ok) {
      return {
        ok: false,
        isOtherAccount: namesOtherAccount(await safeParseJsonResponse(res)),
      };
    }
    const data = await parseJson<{ ok?: boolean; claimed?: number }>(res);
    return { ok: true, claimed: data.claimed ?? 0 };
  } catch {
    return { ok: false };
  }
}

type EmailedLinkResult =
  | { ok: true }
  | {
      ok: false;
      error: string;
      /** Missing when the server gave no answer. */
      status?: number;
      retryAfterMs?: number;
      /** The wait is for everybody on this network, not for this address. */
      isNetworkFull?: boolean;
      /** The address belongs to an account, this one or another. */
      isInUse?: boolean;
      /** The account named in the request is not the one logged in. */
      isOtherAccount?: boolean;
    };

function namesNewEmail(data: unknown): boolean {
  const body = data as { details?: { field?: unknown } | null } | null;
  return body?.details?.field === "newEmail";
}

function namesOtherAccount(data: unknown): boolean {
  const body = data as { error?: { code?: unknown } | null } | null;
  return body?.error?.code === "other_account";
}

function namesNetwork(data: unknown): boolean {
  const body = data as { details?: { limit?: unknown } | null } | null;
  return body?.details?.limit === "network";
}

/** Without a limit, a server that never answers leaves the field locked for good. */
const EMAILED_LINK_TIMEOUT_MS = 20_000;

async function postEmailedLinkRequest(
  path: string,
  body: Record<string, unknown>,
  headers: Record<string, string> = {},
): Promise<EmailedLinkResult> {
  const limit = timeLimit(EMAILED_LINK_TIMEOUT_MS);
  try {
    const res = await fetch(path, {
      method: "POST",
      credentials: "include",
      headers: { ...jsonHeaders, ...headers },
      body: JSON.stringify(body),
      signal: limit.signal,
    });
    if (res.ok) return { ok: true };
    const data = await safeParseJsonResponse(res);
    return {
      ok: false,
      error: shownErrorMessage(res, data),
      status: res.status,
      retryAfterMs: retryAfterFromResponse(res, data),
      isNetworkFull: namesNetwork(data),
      isInUse: namesNewEmail(data),
      isOtherAccount: namesOtherAccount(data),
    };
  } catch {
    return { ok: false, error: DRAFT_SAVE_NETWORK_ERROR };
  } finally {
    limit.clear();
  }
}

export async function requestMagicLink(
  email: string,
  nextPath?: string,
  draft?: CreateFlowState,
): Promise<EmailedLinkResult> {
  const sendsDraft = draft !== undefined && Object.keys(draft).length > 0;
  return postEmailedLinkRequest(
    "/api/auth/magic-link/request",
    {
      email,
      ...(nextPath ? { next: nextPath } : {}),
      ...(sendsDraft ? { draft } : {}),
    },
    sendsDraft ? shownAccountHeaders(draftCopyAccount()) : undefined,
  );
}

/**
 * `userId` is the account the page shows. Without it, whoever is logged in is
 * logged out. With it, what Share kept stays until the caller knows that the
 * login has ended.
 */
export async function logout(
  userId?: string,
): Promise<{ ok: true } | { ok: false; isOtherAccount?: boolean }> {
  if (!userId) forgetKeptShare();
  try {
    const res = await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
      headers: shownAccountHeaders(userId),
    });
    if (res.ok) return { ok: true };
    return {
      ok: false,
      isOtherAccount: namesOtherAccount(await safeParseJsonResponse(res)),
    };
  } catch {
    return { ok: false };
  }
}

/** Emails a confirmation link to `newEmail`. `userId` is the account the page shows. */
export async function requestEmailChange(
  newEmail: string,
  userId: string,
): Promise<EmailedLinkResult> {
  return postEmailedLinkRequest(
    "/api/user/email-change/request",
    { newEmail },
    { [SHOWN_ACCOUNT_HEADER]: userId },
  );
}

export type LoadServerDraftResult =
  | { ok: true; draft: CreateFlowState | null }
  | {
      ok: false;
      /** Nobody is logged in, or not the account the page shows. */
      loggedOut?: true;
    };

/** Review stays blank until the draft is in, so a silent server needs a limit. */
const DRAFT_LOAD_TIMEOUT_MS = 20_000;

/** The version travels with the answers, so a finish can say which save it used. */
function draftWithRevision(
  payload: Record<string, unknown>,
  updatedAt: unknown,
): CreateFlowState {
  const { serverDraftRevision: _older, ...answers } = withStartBehindIt(
    migrateLegacyCreateFlowState(payload),
  );
  const isEmpty = Object.values(answers).every((value) => value === undefined);
  return typeof updatedAt === "string" && !isEmpty
    ? { ...answers, serverDraftRevision: updatedAt }
    : answers;
}

/** One unreadable time must not make the server refuse the whole request. */
function validRevision(revision: string | undefined): string | undefined {
  const time = new Date(revision ?? NaN);
  return Number.isNaN(time.getTime()) ? undefined : time.toISOString();
}

/** Tells "this account has no draft" apart from "the draft could not be read". */
export async function loadServerDraft(
  userId?: string,
): Promise<LoadServerDraftResult> {
  const limit = timeLimit(DRAFT_LOAD_TIMEOUT_MS);
  try {
    const res = await fetch("/api/drafts/me", {
      credentials: "include",
      headers: shownAccountHeaders(userId),
      signal: limit.signal,
    });
    if (
      res.status === 401 ||
      (!res.ok && namesOtherAccount(await safeParseJsonResponse(res)))
    ) {
      return { ok: false, loggedOut: true };
    }
    if (!res.ok) return { ok: false };
    const data = await parseJson<{
      draft: { payload: unknown; updatedAt?: unknown } | null;
    }>(res);
    if (!data.draft?.payload || typeof data.draft.payload !== "object") {
      return { ok: true, draft: null };
    }
    return {
      ok: true,
      draft: draftWithRevision(
        data.draft.payload as Record<string, unknown>,
        data.draft.updatedAt,
      ),
    };
  } catch {
    return { ok: false };
  } finally {
    limit.clear();
  }
}

const PUBLISH_FAILED_FALLBACK =
  "Something went wrong. Check your connection or try again.";

/** Parse JSON body; empty or invalid bodies return `null` (avoids `response.json()` throws). */
async function safeParseJsonResponse(res: Response): Promise<unknown> {
  const text = await res.text();
  const trimmed = text.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return null;
  }
}

export type SaveDraftResult =
  | {
      ok: true;
      /** Missing when nothing was stored: these answers are a finished Rule. */
      revision?: string;
    }
  | {
      ok: false;
      message: string;
      status?: number;
      /**
       * Nothing was saved, because it would replace this save of another draft.
       * Sent back as `serverDraftRevision` it allows exactly that.
       */
      anotherDraft?: string;
      /** The account named in the request is not the one logged in. */
      isOtherAccount?: true;
    };

function anotherDraftFromBody(data: unknown): string | undefined {
  const details = (data as { details?: { anotherDraft?: unknown } } | null)
    ?.details;
  const revision = details?.anotherDraft;
  return typeof revision === "string" ? revision : undefined;
}

/**
 * Wipe the signed-in user's saved draft. With `revision`, only that save: a
 * newer one stays, and that also counts as done.
 */
export async function deleteShownDraft(
  revision?: string,
  userId?: string,
): Promise<"deleted" | "failed" | "otherAccount"> {
  const query = revision ? `?revision=${encodeURIComponent(revision)}` : "";
  const limit = timeLimit(DRAFT_DELETE_TIMEOUT_MS);
  try {
    const res = await fetch(`/api/drafts/me${query}`, {
      method: "DELETE",
      credentials: "include",
      headers: shownAccountHeaders(userId),
      signal: limit.signal,
    });
    if (res.ok) return "deleted";
    return namesOtherAccount(await safeParseJsonResponse(res))
      ? "otherAccount"
      : "failed";
  } catch {
    return "failed";
  } finally {
    limit.clear();
  }
}

/**
 * {@link deleteShownDraft} for callers that only need to know whether the
 * server confirms the draft is gone.
 * Callers that only need a best-effort wipe can ignore a false result
 * (`503` when sync is off, `401` when signed out, or a network error).
 */
export async function deleteServerDraft(
  revision?: string,
  userId?: string,
): Promise<boolean> {
  return (await deleteShownDraft(revision, userId)) === "deleted";
}

/**
 * Save the account's draft. `state.serverDraftRevision` names the save these
 * answers were made from. The server refuses to put them in the place of any
 * other draft.
 */
export async function saveDraftToServer(
  state: CreateFlowState,
  userId?: string,
): Promise<SaveDraftResult> {
  try {
    const res = await fetch("/api/drafts/me", {
      method: "PUT",
      credentials: "include",
      headers: { ...jsonHeaders, ...shownAccountHeaders(userId) },
      body: JSON.stringify({ payload: state }),
    });
    if (res.ok) {
      const data = (await safeParseJsonResponse(res)) as {
        draft?: { updatedAt?: string } | null;
      } | null;
      const revision = data?.draft?.updatedAt;
      return { ok: true as const, ...(revision ? { revision } : {}) };
    }
    const data = await safeParseJsonResponse(res);
    const message = readApiErrorMessage(data);
    const anotherDraft = anotherDraftFromBody(data);
    return {
      ok: false as const,
      message:
        message === "Request failed"
          ? res.statusText?.trim() || "Save failed"
          : message,
      status: res.status,
      ...(anotherDraft ? { anotherDraft } : {}),
      ...(namesOtherAccount(data) ? { isOtherAccount: true as const } : {}),
    };
  } catch {
    return {
      ok: false as const,
      message: DRAFT_SAVE_NETWORK_ERROR,
    };
  }
}

export async function publishRule(
  input: {
    title: string;
    summary?: string;
    document: Record<string, unknown>;
    communityPlace?: CommunityPlace;
    stakeholderEmails?: string[];
    /** For this send only. It never becomes part of the Rule. */
    inviteMessage?: string;
    /** The saved draft and the answers this Rule was made from. */
    draft?: { revision?: string; answers: string };
    /** A guest's id for this draft, so a second press finds the first one's Rule. */
    finishId?: string;
    /** When it was pressed. An older press never replaces a newer one's answers. */
    finishPressedAt?: number;
  },
  userId?: string,
): Promise<
  | {
      ok: true;
      id: string;
      title: string;
      createdAt?: string;
      failedEmails?: string[];
      /** An earlier press saved this Rule; the server did not mail anyone now. */
      alreadySaved?: boolean;
      /** The logo's file was gone, so the Rule was saved without it. */
      logoRemoved?: true;
      /**
       * This Rule was changed or agreed since, or a newer press saved it.
       * The answers sent now did not replace it.
       */
      kept?: {
        summary: string | null;
        document: Record<string, unknown>;
        agreement: RuleAgreement;
      };
    }
  | {
      ok: false;
      error: string;
      /** Missing when no readable answer came, so the Rule may be saved. */
      status?: number;
      retryAfterMs?: number;
      /** The account named in the request is not the one logged in. */
      isOtherAccount?: true;
    }
> {
  const limit = timeLimit(
    finishTimeLimitMs(input.stakeholderEmails?.length ?? 0),
  );
  try {
    const res = await fetch("/api/rules", {
      method: "POST",
      credentials: "include",
      headers: { ...jsonHeaders, ...shownAccountHeaders(userId) },
      signal: limit.signal,
      body: JSON.stringify({
        title: input.title,
        summary: input.summary,
        document: input.document,
        communityPlace: input.communityPlace,
        ...(input.stakeholderEmails?.length
          ? {
              stakeholderEmails: input.stakeholderEmails,
              ...(input.inviteMessage
                ? { inviteMessage: input.inviteMessage }
                : {}),
            }
          : {}),
        ...(input.finishId
          ? { finishId: input.finishId, finishPressedAt: input.finishPressedAt }
          : {}),
        ...(input.draft
          ? {
              draft: {
                revision: validRevision(input.draft.revision),
                answers: input.draft.answers,
              },
            }
          : {}),
      }),
    });
    const data = (await safeParseJsonResponse(res)) as {
      error?: string | { message?: string };
      rule?: {
        id: string;
        title: string;
        createdAt?: string;
        summary?: string | null;
        document?: Record<string, unknown>;
        agreement?: unknown;
      };
      failedEmails?: unknown;
      alreadySaved?: unknown;
      logoRemoved?: unknown;
      kept?: unknown;
    } | null;
    const rule = data && typeof data === "object" ? data.rule : undefined;
    if (!res.ok || !rule) {
      const fromBody =
        data && typeof data === "object" ? readApiErrorMessage(data) : null;
      const msg =
        fromBody && fromBody !== "Request failed"
          ? fromBody
          : res.statusText?.trim() || PUBLISH_FAILED_FALLBACK;
      return {
        ok: false as const,
        error: msg,
        ...(res.ok ? {} : { status: res.status }),
        retryAfterMs: retryAfterFromResponse(res, data),
        ...(namesOtherAccount(data) ? { isOtherAccount: true as const } : {}),
      };
    }
    const failedEmails = Array.isArray(data?.failedEmails)
      ? data.failedEmails.filter(
          (email): email is string =>
            typeof email === "string" && email.trim().length > 0,
        )
      : [];
    return {
      ok: true,
      id: rule.id,
      title: rule.title,
      ...(typeof rule.createdAt === "string" && rule.createdAt.length > 0
        ? { createdAt: rule.createdAt }
        : {}),
      ...(failedEmails.length > 0 ? { failedEmails } : {}),
      ...(data?.alreadySaved === true ? { alreadySaved: true } : {}),
      ...(data?.logoRemoved === true ? { logoRemoved: true as const } : {}),
      ...(data?.kept === true && rule.document
        ? {
            kept: {
              summary: rule.summary ?? null,
              document: rule.document,
              agreement:
                parseRuleAgreement(rule.agreement) ?? emptyRuleAgreement(),
            },
          }
        : {}),
    };
  } catch {
    return {
      ok: false as const,
      error: DRAFT_SAVE_NETWORK_ERROR,
    };
  } finally {
    limit.clear();
  }
}

export async function updatePublishedRule(
  id: string,
  input: {
    title: string;
    summary?: string | null;
    document: Record<string, unknown>;
    communityPlace?: CommunityPlace;
  },
): Promise<
  | { ok: true; agreementChanged?: true; logoRemoved?: true }
  | { ok: false; error: string; status?: number }
> {
  const limit = timeLimit(REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(`/api/rules/${encodeURIComponent(id)}`, {
      method: "PATCH",
      credentials: "include",
      headers: jsonHeaders,
      signal: limit.signal,
      body: JSON.stringify({
        title: input.title,
        summary: input.summary ?? null,
        document: input.document,
        communityPlace: input.communityPlace,
      }),
    });
    const data = await safeParseJsonResponse(res);
    if (!res.ok) {
      const fromBody =
        data && typeof data === "object" ? readApiErrorMessage(data) : null;
      const msg =
        fromBody && fromBody !== "Request failed"
          ? fromBody
          : res.statusText?.trim() || PUBLISH_FAILED_FALLBACK;
      return {
        ok: false as const,
        error: msg,
        status: res.status,
      };
    }
    const { agreementChanged, logoRemoved } = (data ?? {}) as {
      agreementChanged?: unknown;
      logoRemoved?: unknown;
    };
    return {
      ok: true as const,
      ...(agreementChanged === true ? { agreementChanged } : {}),
      ...(logoRemoved === true ? { logoRemoved } : {}),
    };
  } catch {
    return {
      ok: false as const,
      error: DRAFT_SAVE_NETWORK_ERROR,
    };
  } finally {
    limit.clear();
  }
}

export type MyPublishedRule = {
  id: string;
  title: string;
  summary: string | null;
  createdAt: string;
  updatedAt: string;
  /** `owner` = authored rule; `stakeholder` = accepted invite (view only). */
  role: "owner" | "stakeholder";
  logoUrl: string | null;
  /** Own Rules only: deleting this Rule mails somebody a PDF first. */
  hasInvitedPeople?: boolean;
  surfaceColor: string | null;
};

/**
 * Lists the signed-in user’s published rules (**last updated first**, stable by id).
 * Returns `null` on network failure or unauthenticated response.
 */
export async function fetchMyPublishedRules(): Promise<
  MyPublishedRule[] | null
> {
  try {
    const res = await fetch("/api/rules/me", { credentials: "include" });
    if (res.status === 401) return null;
    if (!res.ok) return null;
    const data = (await safeParseJsonResponse(res)) as {
      rules?: MyPublishedRule[];
    } | null;
    if (!data || !Array.isArray(data.rules)) return null;
    const rules = data.rules.filter(
      (r): r is MyPublishedRule =>
        r != null &&
        typeof r === "object" &&
        typeof (r as MyPublishedRule).id === "string" &&
        typeof (r as MyPublishedRule).title === "string" &&
        ((r as MyPublishedRule).role === "owner" ||
          (r as MyPublishedRule).role === "stakeholder"),
    );
    return rules;
  } catch {
    return null;
  }
}

export type PublishedRuleDetailForClient = {
  id: string;
  title: string;
  summary: string | null;
  document: unknown;
  createdAt?: string;
  ownerEmail?: string | null;
  agreement?: RuleAgreement;
};

export type FetchPublishedRuleDetailResult = {
  rule: PublishedRuleDetailForClient;
  viewerIsOwner: boolean;
};

/**
 * `notFound` is only the server's own answer: the Rule was deleted, or this
 * person may not read it. Anything else that went wrong is `failed`.
 */
export type LoadPublishedRuleDetailResult =
  | { ok: true; detail: FetchPublishedRuleDetailResult }
  | { ok: false; reason: "notFound" | "failed" };

/** Loads a published Rule for the browser (credentials included). */
export async function loadPublishedRuleDetail(
  id: string,
): Promise<LoadPublishedRuleDetailResult> {
  const failed = { ok: false, reason: "failed" } as const;
  try {
    const res = await fetch(`/api/rules/${encodeURIComponent(id)}`, {
      credentials: "include",
      cache: "no-store",
    });
    if (res.status === 404) {
      const body = (await safeParseJsonResponse(res)) as {
        error?: { code?: unknown };
      } | null;
      return body?.error?.code === "not_found"
        ? { ok: false, reason: "notFound" }
        : failed;
    }
    if (!res.ok) return failed;
    const data = (await safeParseJsonResponse(res)) as {
      rule?: PublishedRuleDetailForClient;
      viewerIsOwner?: unknown;
    } | null;
    if (
      !data ||
      !data.rule ||
      typeof data.rule.id !== "string" ||
      typeof data.rule.title !== "string" ||
      typeof data.viewerIsOwner !== "boolean"
    ) {
      return failed;
    }
    const ownerEmailRaw = data.rule.ownerEmail;
    const ownerEmail =
      typeof ownerEmailRaw === "string" && ownerEmailRaw.trim().length > 0
        ? ownerEmailRaw.trim().toLowerCase()
        : ownerEmailRaw === null
          ? null
          : undefined;
    const agreement = parseRuleAgreement(data.rule.agreement);
    return {
      ok: true,
      detail: {
        rule: {
          ...data.rule,
          ...(ownerEmail !== undefined ? { ownerEmail } : {}),
          ...(agreement ? { agreement } : {}),
        },
        viewerIsOwner: data.viewerIsOwner,
      },
    };
  } catch {
    return failed;
  }
}

/** {@link loadPublishedRuleDetail} for callers that treat every failure alike. */
export async function fetchPublishedRuleDetail(
  id: string,
): Promise<FetchPublishedRuleDetailResult | null> {
  const loaded = await loadPublishedRuleDetail(id);
  return loaded.ok ? loaded.detail : null;
}

/** `unsent`: the server stopped before the mail went out. */
const STAKEHOLDER_STATUSES = [
  "pending",
  "accepted",
  "sending",
  "unsent",
] as const;

export type RuleStakeholderStatus = (typeof STAKEHOLDER_STATUSES)[number];

export type RuleStakeholderListItem = {
  id: string;
  email: string;
  invitedAt: string;
  acceptedAt: string | null;
  status: RuleStakeholderStatus;
};

function parseStakeholdersPayload(data: unknown): RuleStakeholderListItem[] | null {
  if (!data || typeof data !== "object" || !("stakeholders" in data)) {
    return null;
  }
  const raw = (data as { stakeholders: unknown }).stakeholders;
  if (!Array.isArray(raw)) return null;
  const out: RuleStakeholderListItem[] = [];
  for (const x of raw) {
    if (
      !x ||
      typeof x !== "object" ||
      typeof (x as { id?: unknown }).id !== "string" ||
      typeof (x as { email?: unknown }).email !== "string" ||
      typeof (x as { invitedAt?: unknown }).invitedAt !== "string" ||
      !STAKEHOLDER_STATUSES.includes(
        (x as { status?: unknown }).status as RuleStakeholderStatus,
      )
    ) {
      continue;
    }
    const acceptedRaw = (x as { acceptedAt?: unknown }).acceptedAt;
    const acceptedAt =
      acceptedRaw === null
        ? null
        : typeof acceptedRaw === "string"
          ? acceptedRaw
          : null;
    out.push({
      id: (x as { id: string }).id,
      email: (x as { email: string }).email,
      invitedAt: (x as { invitedAt: string }).invitedAt,
      acceptedAt,
      status: (x as { status: RuleStakeholderStatus }).status,
    });
  }
  return out;
}

export async function fetchRuleStakeholders(
  ruleId: string,
): Promise<RuleStakeholderListItem[] | null> {
  const limit = timeLimit(REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(
      `/api/rules/${encodeURIComponent(ruleId)}/stakeholders`,
      { credentials: "include", signal: limit.signal },
    );
    if (!res.ok) return null;
    const data = await safeParseJsonResponse(res);
    return parseStakeholdersPayload(data);
  } catch {
    return null;
  } finally {
    limit.clear();
  }
}

export type RuleStakeholderMutationResult =
  | { ok: true }
  | {
      ok: false;
      error: string;
      /** 0 when no answer came: the server may have done the work. */
      status: number;
      retryAfterMs?: number;
      /** The mail itself was refused, so nobody got anything. */
      mailFailed?: true;
    };

/** Tells our own "the mail was refused" from a gateway's 502. */
function mailFailedFrom(data: unknown): { mailFailed?: true } {
  const error = (data as { error?: { code?: unknown } } | null)?.error;
  return error?.code === "mail_failed" ? { mailFailed: true } : {};
}

export async function addRuleStakeholder(
  ruleId: string,
  email: string,
  message?: string,
): Promise<RuleStakeholderMutationResult> {
  const limit = timeLimit(REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(
      `/api/rules/${encodeURIComponent(ruleId)}/stakeholders`,
      {
        method: "POST",
        credentials: "include",
        headers: jsonHeaders,
        signal: limit.signal,
        body: JSON.stringify({ email, ...(message ? { message } : {}) }),
      },
    );
    if (res.ok) return { ok: true };
    const data = await safeParseJsonResponse(res);
    return {
      ok: false as const,
      error: readApiErrorMessage(data),
      status: res.status,
      retryAfterMs: retryAfterFromResponse(res, data),
      ...mailFailedFrom(data),
    };
  } catch {
    return {
      ok: false as const,
      error: DRAFT_SAVE_NETWORK_ERROR,
      status: 0,
    };
  } finally {
    limit.clear();
  }
}

export async function deleteRuleStakeholder(
  ruleId: string,
  stakeholderId: string,
): Promise<RuleStakeholderMutationResult> {
  const limit = timeLimit(REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(
      `/api/rules/${encodeURIComponent(ruleId)}/stakeholders/${encodeURIComponent(stakeholderId)}`,
      { method: "DELETE", credentials: "include", signal: limit.signal },
    );
    if (res.ok) return { ok: true };
    const data = await safeParseJsonResponse(res);
    return {
      ok: false as const,
      error: readApiErrorMessage(data),
      status: res.status,
    };
  } catch {
    return {
      ok: false as const,
      error: DRAFT_SAVE_NETWORK_ERROR,
      status: 0,
    };
  } finally {
    limit.clear();
  }
}

export type DeleteRuleResult =
  | {
      ok: true;
      /** The Rule had people invited to it. */
      invitedPeople: boolean;
    }
  | { ok: false; error: string; status: number };

export async function deletePublishedRule(
  id: string,
): Promise<DeleteRuleResult> {
  try {
    const res = await fetch(`/api/rules/${encodeURIComponent(id)}`, {
      method: "DELETE",
      credentials: "include",
    });
    if (res.ok) {
      const deleted = (await safeParseJsonResponse(res)) as {
        invitedPeople?: unknown;
      } | null;
      return {
        ok: true as const,
        invitedPeople: deleted?.invitedPeople === true,
      };
    }
    const data = await safeParseJsonResponse(res);
    return {
      ok: false as const,
      error: shownErrorMessage(res, data),
      status: res.status,
    };
  } catch {
    return {
      ok: false as const,
      error: DRAFT_SAVE_NETWORK_ERROR,
      status: 0,
    };
  }
}

export type DuplicateRuleResult =
  | { ok: true; id: string; title: string }
  | { ok: false; error: string; status: number };

export type MakeCopyRuleResult =
  | {
      ok: true;
      id: string;
      title: string;
      summary: string | null;
      document: Record<string, unknown>;
      copiedFromTitle: string;
      copiedNameHit: CopiedNameHit | null;
    }
  | {
      ok: false;
      error: string;
      status: number;
      /** Set when this account made a copy of the same Rule a moment ago. */
      retryAfterMs?: number;
    };

export type MakeCopyRuleFailure = Extract<MakeCopyRuleResult, { ok: false }>;

export function makeCopyPublishedRule(
  id: string,
  title: string,
  logoUrl: string | null,
): Promise<MakeCopyRuleResult> {
  return requestCopy(
    `/api/rules/${encodeURIComponent(id)}/make-copy`,
    title,
    logoUrl,
  );
}

export function copyTeamRule(
  title: string,
  logoUrl: string | null,
): Promise<MakeCopyRuleResult> {
  return requestCopy("/api/team-rule/duplicate", title, logoUrl);
}

export function duplicateUseCaseTemplate(
  slug: string,
  title: string,
  logoUrl: string | null,
): Promise<MakeCopyRuleResult> {
  return requestCopy(
    `/api/use-cases/${encodeURIComponent(slug)}/duplicate`,
    title,
    logoUrl,
  );
}

async function requestCopy(
  path: string,
  title: string,
  logoUrl: string | null,
): Promise<MakeCopyRuleResult> {
  try {
    const res = await fetch(path, {
      method: "POST",
      credentials: "include",
      headers: jsonHeaders,
      body: JSON.stringify({
        title,
        ...(logoUrl ? { communityAvatarUrl: logoUrl } : {}),
      }),
    });
    const data = (await safeParseJsonResponse(res)) as {
      rule?: {
        id: string;
        title: string;
        summary?: string | null;
        document?: Record<string, unknown>;
        copiedFromTitle?: string;
        copiedNameHit?: CopiedNameHit | null;
      };
    } | null;
    const rule = data && typeof data === "object" ? data.rule : undefined;
    const document = rule?.document;
    if (
      !res.ok ||
      !rule ||
      typeof rule.id !== "string" ||
      typeof rule.title !== "string" ||
      !document ||
      typeof document !== "object" ||
      Array.isArray(document)
    ) {
      const fromBody =
        data && typeof data === "object" ? readApiErrorMessage(data) : null;
      const msg =
        fromBody && fromBody !== "Request failed"
          ? fromBody
          : PUBLISH_FAILED_FALLBACK;
      return {
        ok: false as const,
        error: msg,
        status: res.status,
        retryAfterMs: retryAfterFromResponse(res, data),
      };
    }
    noteCopiedRuleId(rule.id);
    return {
      ok: true,
      id: rule.id,
      title: rule.title,
      summary: typeof rule.summary === "string" ? rule.summary : null,
      document,
      copiedFromTitle:
        typeof rule.copiedFromTitle === "string" ? rule.copiedFromTitle : "",
      copiedNameHit: rule.copiedNameHit ?? null,
    };
  } catch {
    return {
      ok: false as const,
      error: DRAFT_SAVE_NETWORK_ERROR,
      status: 0,
    };
  }
}

export async function resendExpiredStakeholderInvite(
  token: string,
  email: string,
): Promise<
  | { ok: true; ruleDeleted: boolean }
  | { ok: false; error: string; retryAfterMs?: number }
> {
  try {
    const res = await fetch("/api/invites/rule-stakeholder/resend", {
      method: "POST",
      credentials: "include",
      headers: jsonHeaders,
      body: JSON.stringify({ token, email }),
    });
    const data = await safeParseJsonResponse(res);
    if (!res.ok) {
      const fromBody =
        data && typeof data === "object" ? readApiErrorMessage(data) : null;
      return {
        ok: false as const,
        error: fromBody && fromBody !== "Request failed"
          ? fromBody
          : DRAFT_SAVE_NETWORK_ERROR,
        retryAfterMs: retryAfterFromResponse(res, data),
      };
    }
    return {
      ok: true,
      ruleDeleted:
        (data as { ruleDeleted?: unknown } | null)?.ruleDeleted === true,
    };
  } catch {
    return { ok: false as const, error: DRAFT_SAVE_NETWORK_ERROR };
  }
}

export async function duplicatePublishedRule(
  id: string,
): Promise<DuplicateRuleResult> {
  try {
    const res = await fetch(
      `/api/rules/${encodeURIComponent(id)}/duplicate`,
      {
        method: "POST",
        credentials: "include",
      },
    );
    const data = (await safeParseJsonResponse(res)) as {
      rule?: { id: string; title: string };
    } | null;
    const rule = data && typeof data === "object" ? data.rule : undefined;
    if (!res.ok || !rule) {
      const fromBody =
        data && typeof data === "object" ? readApiErrorMessage(data) : null;
      const msg =
        fromBody && fromBody !== "Request failed"
          ? fromBody
          : PUBLISH_FAILED_FALLBACK;
      return {
        ok: false as const,
        error: msg,
        status: res.status,
      };
    }
    noteCopiedRuleId(rule.id);
    return { ok: true, id: rule.id, title: rule.title };
  } catch {
    return {
      ok: false as const,
      error: DRAFT_SAVE_NETWORK_ERROR,
      status: 0,
    };
  }
}

type RuleShareResult<T> =
  | { ok: true; share: T }
  | { ok: false; status: number; error: string };

export type FetchRuleShareResult = RuleShareResult<RuleShareSettings>;

type FetchGuestRuleShareResult = RuleShareResult<GuestRuleShareSettings>;

function isGuestRuleShareSettings(
  value: unknown,
): value is GuestRuleShareSettings {
  if (!value || typeof value !== "object") return false;
  const o = value as Record<string, unknown>;
  return (
    isRuleVisibility(o.visibility) &&
    typeof o.shareUrl === "string" &&
    typeof o.title === "string"
  );
}

function isRuleShareSettings(value: unknown): value is RuleShareSettings {
  if (!isGuestRuleShareSettings(value)) return false;
  const o = value as Record<string, unknown>;
  return typeof o.ownerEmail === "string" && Array.isArray(o.readers);
}

async function requestRuleShare<
  T extends Pick<GuestRuleShareSettings, "visibility">,
>(
  ruleId: string,
  isShare: (_value: unknown) => _value is T,
  init?: RequestInit,
): Promise<RuleShareResult<T>> {
  const limit = timeLimit(REQUEST_TIMEOUT_MS);
  const tellThePage = ruleLinkAnswer(ruleId, init?.method === "PATCH");
  try {
    const res = await fetch(
      `/api/rules/${encodeURIComponent(ruleId)}/share`,
      { credentials: "include", signal: limit.signal, ...init },
    );
    const data = await safeParseJsonResponse(res);
    if (!res.ok) {
      return {
        ok: false as const,
        status: res.status,
        error: readApiErrorMessage(data),
      };
    }
    const share =
      data && typeof data === "object" && "share" in data
        ? (data as { share: unknown }).share
        : null;
    if (!isShare(share)) {
      return {
        ok: false as const,
        status: res.status,
        error: DRAFT_SAVE_NETWORK_ERROR,
      };
    }
    tellThePage(share.visibility);
    return { ok: true as const, share };
  } catch {
    return {
      ok: false as const,
      status: 0,
      error: DRAFT_SAVE_NETWORK_ERROR,
    };
  } finally {
    limit.clear();
  }
}

function patchShareInit(
  visibility: "private" | "shared_by_link",
  communityAgreed?: boolean,
): RequestInit {
  return {
    method: "PATCH",
    headers: jsonHeaders,
    body: JSON.stringify({
      visibility,
      ...(communityAgreed !== undefined ? { communityAgreed } : {}),
    }),
  };
}

export function fetchRuleShare(ruleId: string): Promise<FetchRuleShareResult> {
  return requestRuleShare(ruleId, isRuleShareSettings);
}

export function patchRuleShare(
  ruleId: string,
  visibility: "private" | "shared_by_link",
  communityAgreed?: boolean,
): Promise<FetchRuleShareResult> {
  return requestRuleShare(
    ruleId,
    isRuleShareSettings,
    patchShareInit(visibility, communityAgreed),
  );
}

/** Logged out, in the browser that finished the Rule. Any other gets a 401. */
export function fetchGuestRuleShare(
  ruleId: string,
): Promise<FetchGuestRuleShareResult> {
  return requestRuleShare(ruleId, isGuestRuleShareSettings);
}

export function patchGuestRuleShare(
  ruleId: string,
  visibility: "private" | "shared_by_link",
  communityAgreed?: boolean,
): Promise<FetchGuestRuleShareResult> {
  return requestRuleShare(
    ruleId,
    isGuestRuleShareSettings,
    patchShareInit(visibility, communityAgreed),
  );
}

export type PatchRuleAgreementResult =
  | {
      ok: true;
      agreement: RuleAgreement;
    }
  | { ok: false; error: string; status: number };

export async function patchRuleAgreement(
  ruleId: string,
  input: { date: string; how: string },
): Promise<PatchRuleAgreementResult> {
  try {
    const res = await fetch(
      `/api/rules/${encodeURIComponent(ruleId)}/agreement`,
      {
        method: "PATCH",
        credentials: "include",
        headers: jsonHeaders,
        body: JSON.stringify({
          date: input.date,
          how: input.how,
        }),
      },
    );
    const data = await safeParseJsonResponse(res);
    if (!res.ok) {
      return {
        ok: false as const,
        error: readApiErrorMessage(data),
        status: res.status,
      };
    }
    const agreement = parseRuleAgreement(
      (data as { agreement?: unknown } | null)?.agreement,
    );
    if (!agreement) {
      return {
        ok: false as const,
        error: DRAFT_SAVE_NETWORK_ERROR,
        status: res.status,
      };
    }
    return { ok: true as const, agreement };
  } catch {
    return {
      ok: false as const,
      error: DRAFT_SAVE_NETWORK_ERROR,
      status: 0,
    };
  }
}

export type DeleteAccountResult =
  | { ok: true }
  | {
      ok: false;
      error: string;
      /**
       * `anotherAccount`: the login is not `userId`'s, and nothing was deleted.
       * `unconfirmed`: the server may have deleted the account, or still be at it.
       */
      reason: "refused" | "anotherAccount" | "unconfirmed";
    };

/** Refusals the server only gives before it deletes anything. */
const ACCOUNT_KEPT_STATUSES = [400, 401, 403, 429];

/**
 * Permanently deletes the account `userId`, if it is the one logged in.
 * Caller should redirect and refresh UI.
 */
export async function deleteAccount(
  userId: string,
): Promise<DeleteAccountResult> {
  try {
    const res = await fetch("/api/user/me", {
      method: "DELETE",
      credentials: "include",
      headers: { [SHOWN_ACCOUNT_HEADER]: userId },
    });
    const data = await safeParseJsonResponse(res);
    if (res.status === 200 && (data as { ok?: unknown } | null)?.ok === true) {
      return { ok: true as const };
    }
    return {
      ok: false as const,
      error: shownErrorMessage(res, data),
      reason:
        namesOtherAccount(data)
          ? "anotherAccount"
          : ACCOUNT_KEPT_STATUSES.includes(res.status)
            ? "refused"
            : "unconfirmed",
    };
  } catch {
    return {
      ok: false as const,
      error: DRAFT_SAVE_NETWORK_ERROR,
      reason: "unconfirmed",
    };
  }
}

export type ServerDraftForProfile =
  | { hasDraft: false }
  | { hasDraft: true; updatedAt: string; state: CreateFlowState };

/**
 * Fetches the signed-in user’s server draft for the profile page. Returns
 * `null` on auth/transport failure.
 */
export async function fetchServerDraftForProfile(
  userId?: string,
): Promise<ServerDraftForProfile | "otherAccount" | null> {
  try {
    const res = await fetch("/api/drafts/me", {
      credentials: "include",
      headers: shownAccountHeaders(userId),
    });
    if (!res.ok) {
      return namesOtherAccount(await safeParseJsonResponse(res))
        ? "otherAccount"
        : null;
    }
    const data = (await parseJson(res)) as {
      draft: { payload: unknown; updatedAt: string } | null;
    };
    if (!data.draft) {
      return { hasDraft: false };
    }
    const payload = data.draft.payload;
    const state: CreateFlowState =
      payload && typeof payload === "object"
        ? draftWithRevision(
            payload as Record<string, unknown>,
            data.draft.updatedAt,
          )
        : {};
    const rawUpdated = data.draft.updatedAt;
    const updatedAt =
      typeof rawUpdated === "string"
        ? rawUpdated
        : new Date().toISOString();
    return { hasDraft: true, updatedAt, state };
  } catch {
    return null;
  }
}
