import type { CreateFlowState } from "../../app/(app)/create/types";
import { canonicalJson } from "./canonicalJson";
import { EPHEMERAL_CREATE_FLOW_DRAFT_KEYS } from "./draftHydrationUtils";
import { migrateLegacyCreateFlowState } from "./migrateLegacyCreateFlowState";

/** Written by the page on its own, so a change here is not a changed answer. */
const NOT_ANSWERS = new Set([
  ...EPHEMERAL_CREATE_FLOW_DRAFT_KEYS,
  "cardsKeepingStoredWords",
  "communityAvatarFileName",
  // Its text is in `communityLocation`, which is the answer.
  "communityPlace",
  "editingPublishedRuleId",
  "failedInviteEmails",
  "inviteAttempt",
  "methodSectionsPinCommitted",
  "pendingTemplateAction",
  "storedCardIds",
  "templateReviewBackSlug",
  "templateReviewEntryFromCreateFlow",
]);

function isBlank(value: unknown): boolean {
  if (value === undefined || value === null || value === "") return true;
  return typeof value === "object" && Object.keys(value).length === 0;
}

/** Drafts are trimmed and lowercased on their way into the database. */
function savedForm(key: string, value: unknown): unknown {
  if (key === "stakeholderEmails" && Array.isArray(value)) {
    return value.map((email) => String(email).trim().toLowerCase());
  }
  if (key === "setupTraits" && value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).filter(([, on]) => on));
  }
  return value;
}

/** The page fills these in itself, so what is left of them alone is no draft. */
function isUntouched(key: string, value: unknown): boolean {
  if (typeof value === "string") return value.trim() === "";
  const groups =
    key === "communityStructureChipSnapshots"
      ? Object.values(value as object)
      : key === "coreValuesChipsSnapshot"
        ? [value]
        : null;
  return (
    groups !== null &&
    groups.every(
      (rows) =>
        !Array.isArray(rows) ||
        rows.every((row) => row?.state === "unselected"),
    )
  );
}

/** Every answer a person gave. A key nobody thought of counts as one. */
export function givenAnswers(state: CreateFlowState): Record<string, unknown> {
  const answers: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(state)) {
    if (NOT_ANSWERS.has(key)) continue;
    const saved = savedForm(key, value);
    if (!isBlank(saved) && !isUntouched(key, saved)) answers[key] = saved;
  }
  return answers;
}

/** The address says where a login link went. It is no answer about a community. */
export function withoutAddress(
  answers: CreateFlowState | null,
): CreateFlowState {
  return { ...answers, communitySaveEmail: undefined };
}

/** True once a person has given an answer: only then is there a draft to lose. */
export function createFlowStateHasAnswers(state: CreateFlowState): boolean {
  // A guest's logo can be no more than this name until they log in.
  return (
    Boolean(state.communityAvatarFileName?.trim()) ||
    Object.keys(givenAnswers(state)).length > 0
  );
}

/** 53 bits: enough to tell one person's versions apart, not a secret. */
function shortHash(text: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

/**
 * Names one version of a person's answers. Finish sends it and the server works
 * it out again from the saved draft, so any key not listed above counts: a
 * draft is only cleared when nothing in it is newer than the finished Rule.
 */
export function answersVersion(state: CreateFlowState): string {
  const answers: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(
    migrateLegacyCreateFlowState(state),
  )) {
    if (NOT_ANSWERS.has(key)) continue;
    const saved = savedForm(key, value);
    if (!isBlank(saved)) answers[key] = saved;
  }
  return shortHash(canonicalJson(answers));
}
