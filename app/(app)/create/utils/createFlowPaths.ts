/**
 * Central `/create/...` path builders (Linear CR-92 §2).
 * Prefer these over string literals so layout, redirects, hooks, and tests stay aligned.
 */

import type { CreateFlowStep } from "../types";
import {
  CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY,
  CREATE_FLOW_REVIEW_RETURN_QUERY_KEY,
  FIRST_STEP,
} from "./flowSteps";

/** Associates the name and place fields with the step’s Enter key. */
export const CREATE_FLOW_TEXT_STEP_FORM_ID = "create-flow-text-step";

/** Associates the save-progress email field with the layout footer submit. */
export const CREATE_FLOW_COMMUNITY_SAVE_FORM_ID =
  "create-flow-community-save";

export const CREATE_ROUTES = {
  root: "/",
  createRoot: "/create",
  /** Direct path to the first wizard step so client navigations skip the redirect hop. */
  createFirstStep: `/create/${FIRST_STEP}`,
  review: "/create/review",
  /** In-flow template catalog (wizard chrome). Marketing catalog remains `/templates`. */
  templatesPicker: "/create/templates",
  finalReview: "/create/final-review",
  /** "Read the whole Rule". Open it with {@link createReadRulePath}. */
  readRule: "/create/read",
  completed: "/create/completed",
  editRule: "/create/edit-rule",
} as const;

/**
 * Post-login return and session-gate paths on wizard steps.
 * (Also used when `pathname` is unknown but `syncDraft` must be appended.)
 */
export const CREATE_FLOW_SYNC_DRAFT_QUERY = "syncDraft" as const;
export const CREATE_FLOW_SYNC_DRAFT_VALUE = "1" as const;

export function createFlowStepPathWithSyncDraft(step: CreateFlowStep): string {
  return createFlowStepPath(step, {
    [CREATE_FLOW_SYNC_DRAFT_QUERY]: CREATE_FLOW_SYNC_DRAFT_VALUE,
  });
}

/**
 * Random id of one request for a save link. It travels in the link's return
 * path and stays in the browser that asked, so {@link PostLoginDraftTransfer}
 * can tell its own link from one another browser asked for.
 */
export const CREATE_FLOW_DRAFT_SAVE_QUERY = "draftSave" as const;

function rewriteReturnPathQuery(
  path: string,
  rewrite: (_params: URLSearchParams) => void,
): string {
  const [beforeHash, ...hash] = path.split("#");
  const [pathname, ...query] = beforeHash.split("?");
  const params = new URLSearchParams(query.join("?"));
  rewrite(params);
  const q = params.toString();
  return [q ? `${pathname}?${q}` : pathname, ...hash].join("#");
}

/** Only a `syncDraft` path moves a draft, so any other path stays as it is. */
function withDraftReturnQuery(
  path: string,
  name: string,
  value: string,
): string {
  if (!path.includes("?")) return path;
  let isDraftReturn = false;
  const named = rewriteReturnPathQuery(path, (params) => {
    isDraftReturn =
      params.get(CREATE_FLOW_SYNC_DRAFT_QUERY) === CREATE_FLOW_SYNC_DRAFT_VALUE;
    params.set(name, value);
  });
  return isDraftReturn ? named : path;
}

export function withDraftSaveId(path: string, saveId: string): string {
  return withDraftReturnQuery(path, CREATE_FLOW_DRAFT_SAVE_QUERY, saveId);
}

/**
 * The save a login link made of its own draft. Without it the browser that
 * asked for the link could not tell that save from another device's.
 */
export const CREATE_FLOW_LINK_REVISION_QUERY = "draftRevision" as const;

export function withLinkRevision(path: string, revision: string): string {
  return withDraftReturnQuery(path, CREATE_FLOW_LINK_REVISION_QUERY, revision);
}

/** True for a page of the create flow that a login link brings a draft back to. */
export function isDraftReturnPath(path: string): boolean {
  if (!path.startsWith(`${CREATE_ROUTES.createRoot}/`)) return false;
  const query = path.split("#")[0].split("?")[1];
  return (
    new URLSearchParams(query).get(CREATE_FLOW_SYNC_DRAFT_QUERY) ===
    CREATE_FLOW_SYNC_DRAFT_VALUE
  );
}

export type CreateFlowPathQuery = Record<
  string,
  string | number | boolean | undefined
>;

/**
 * Path for a wizard step: `/create/{screenId}` with optional query string.
 */
export function createFlowStepPath(
  step: CreateFlowStep,
  query?: CreateFlowPathQuery,
): string {
  const base = `/create/${step}`;
  if (query == null || Object.keys(query).length === 0) return base;
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined) continue;
    sp.set(k, String(v));
  }
  const q = sp.toString();
  return q.length > 0 ? `${base}?${q}` : base;
}

/** The draft as one page. Back there returns to `reviewReturn`. */
export function createReadRulePath(
  reviewReturn: "final-review" | "edit-rule",
): string {
  return `${CREATE_ROUTES.readRule}?${CREATE_FLOW_REVIEW_RETURN_QUERY_KEY}=${reviewReturn}`;
}

export function createCompletedPath(query?: CreateFlowPathQuery): string {
  return createFlowStepPath("completed", query);
}

/**
 * Navigate back from a facet step to final-review / edit-rule, dropping
 * `reviewReturn` and `manageStakeholders` from the current query while preserving other params.
 */
export function createFlowStepPathAfterStrippingReviewReturn(
  step: CreateFlowStep,
  searchParams: URLSearchParams | null | undefined,
): string {
  const params = new URLSearchParams(searchParams?.toString() ?? "");
  params.delete(CREATE_FLOW_REVIEW_RETURN_QUERY_KEY);
  params.delete(CREATE_FLOW_MANAGE_STAKEHOLDERS_QUERY);
  const query: CreateFlowPathQuery = {};
  params.forEach((value, key) => {
    query[key] = value;
  });
  return createFlowStepPath(
    step,
    Object.keys(query).length > 0 ? query : undefined,
  );
}
