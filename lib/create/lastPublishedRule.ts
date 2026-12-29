import type { RuleAgreement } from "../ruleAgreement";
import { emptyRuleAgreement, parseRuleAgreement } from "../ruleAgreement";
import type { PublishedRuleDetailForClient } from "./api";
import type { CopiedNameHit } from "./copiedRuleDocument";
import type { RuleExportSource } from "./ruleExportModel";

/**
 * Bridges final-review → completed without query strings, and re-opens a rule
 * from profile (`/create/completed?ruleId=…`) after GET /api/rules/[id].
 * Stakeholder cards on Profile open `/rules/[id]`, which sends accepted
 * readers to `/invite/[id]`.
 */
export const CREATE_FLOW_LAST_PUBLISHED_KEY = "createFlow.lastPublished";

/**
 * Sent on `window` after a write, so a page already showing the finished Rule
 * redraws. Clearing sends nothing: the page someone is leaving stays as it is.
 */
export const LAST_PUBLISHED_WRITTEN_EVENT = "createFlow.lastPublishedWritten";

export const GUEST_COMPLETED_BANNER = {
  claimHint: "claimHint",
  invitesSkipped: "invitesSkipped",
} as const;

export type GuestCompletedBanner =
  (typeof GUEST_COMPLETED_BANNER)[keyof typeof GUEST_COMPLETED_BANNER];

export type StoredLastPublishedRule = {
  id: string;
  title: string;
  summary?: string | null;
  document: Record<string, unknown>;
  /** ISO date the Rule was finished, for RULE.md front matter. */
  finishedAt?: string;
  /** Present after Make a copy; drives the copy-ready banner and lavender surface. */
  copiedFromTitle?: string;
  copiedNameHit?: CopiedNameHit | null;
  /** Guest-finish hint, shown in the Rule column so it cannot cover Values. */
  guestBanner?: GuestCompletedBanner;
  ownerEmail?: string | null;
  agreement?: RuleAgreement;
};

export function storedRuleToExportSource(
  stored: StoredLastPublishedRule,
): RuleExportSource {
  return {
    id: stored.id,
    title: stored.title,
    summary: stored.summary,
    document: stored.document,
    finishedAt: stored.finishedAt,
    agreementRecorded: stored.agreement?.recorded ?? false,
    agreementDate: stored.agreement?.date ?? null,
    agreementHow: stored.agreement?.how ?? null,
    agreementChanged: stored.agreement?.changed ?? false,
  };
}

export function finishedAtIso(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim().length > 0) {
    const date = new Date(value);
    if (!Number.isNaN(date.getTime())) return date.toISOString();
  }
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  return undefined;
}

/** Null when the Rule holds no document, so there is nothing to show or edit. */
export function storedRuleFromDetail(
  rule: PublishedRuleDetailForClient,
): StoredLastPublishedRule | null {
  const { document } = rule;
  if (
    document === null ||
    typeof document !== "object" ||
    Array.isArray(document)
  ) {
    return null;
  }
  const finishedAt = finishedAtIso(rule.createdAt);
  const { ownerEmail } = rule;
  return {
    id: rule.id,
    title: rule.title,
    summary: rule.summary,
    document: document as Record<string, unknown>,
    ...(finishedAt ? { finishedAt } : {}),
    ...(typeof ownerEmail === "string" || ownerEmail === null
      ? { ownerEmail }
      : {}),
    agreement: rule.agreement ?? emptyRuleAgreement(),
  };
}

export function writeLastPublishedRule(data: StoredLastPublishedRule): void {
  if (typeof sessionStorage === "undefined") return;
  sessionStorage.setItem(CREATE_FLOW_LAST_PUBLISHED_KEY, JSON.stringify(data));
  window.dispatchEvent(new Event(LAST_PUBLISHED_WRITTEN_EVENT));
}

export function clearLastPublishedRule(): void {
  if (typeof sessionStorage === "undefined") return;
  sessionStorage.removeItem(CREATE_FLOW_LAST_PUBLISHED_KEY);
}

export function readLastPublishedRule(): StoredLastPublishedRule | null {
  if (typeof sessionStorage === "undefined") return null;
  const raw = sessionStorage.getItem(CREATE_FLOW_LAST_PUBLISHED_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return null;
    const o = parsed as Record<string, unknown>;
    if (typeof o.id !== "string" || typeof o.title !== "string") return null;
    const doc = o.document;
    if (doc === null || typeof doc !== "object" || Array.isArray(doc)) {
      return null;
    }
    const summaryVal = o.summary;
    let summary: string | null | undefined;
    if (typeof summaryVal === "string") {
      summary = summaryVal;
    } else if (summaryVal === null) {
      summary = null;
    } else {
      summary = undefined;
    }
    let finishedAt: string | undefined;
    if (typeof o.finishedAt === "string" && o.finishedAt.trim().length > 0) {
      finishedAt = o.finishedAt;
    }
    let copiedFromTitle: string | undefined;
    if (
      typeof o.copiedFromTitle === "string" &&
      o.copiedFromTitle.trim().length > 0
    ) {
      copiedFromTitle = o.copiedFromTitle;
    }
    let copiedNameHit: CopiedNameHit | null | undefined;
    if (o.copiedNameHit && typeof o.copiedNameHit === "object") {
      const hit = o.copiedNameHit as Record<string, unknown>;
      if (
        typeof hit.categoryName === "string" &&
        typeof hit.entryTitle === "string"
      ) {
        copiedNameHit = {
          categoryName: hit.categoryName,
          entryTitle: hit.entryTitle,
          ...(typeof hit.lines === "number" ? { lines: hit.lines } : {}),
          ...(typeof hit.name === "string" ? { name: hit.name } : {}),
          isOneEntry: hit.isOneEntry === true,
          namesPeople: hit.namesPeople === true,
        };
      }
    }
    let guestBanner: GuestCompletedBanner | undefined;
    if (
      o.guestBanner === GUEST_COMPLETED_BANNER.claimHint ||
      o.guestBanner === GUEST_COMPLETED_BANNER.invitesSkipped
    ) {
      guestBanner = o.guestBanner;
    }
    let ownerEmail: string | null | undefined;
    if (typeof o.ownerEmail === "string" && o.ownerEmail.trim().length > 0) {
      ownerEmail = o.ownerEmail.trim().toLowerCase();
    } else if (o.ownerEmail === null) {
      ownerEmail = null;
    }
    const agreement = parseRuleAgreement(o.agreement) ?? undefined;
    return {
      id: o.id,
      title: o.title,
      summary,
      document: doc as Record<string, unknown>,
      ...(finishedAt ? { finishedAt } : {}),
      ...(copiedFromTitle ? { copiedFromTitle } : {}),
      ...(copiedNameHit ? { copiedNameHit } : {}),
      ...(guestBanner ? { guestBanner } : {}),
      ...(ownerEmail !== undefined ? { ownerEmail } : {}),
      ...(agreement ? { agreement } : {}),
    };
  } catch {
    return null;
  }
}
