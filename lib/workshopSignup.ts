/**
 * Shared workshop-signup constants and routing. Safe for the form and the server.
 * Member count never maps to a price.
 */

export const WORKSHOP_SIGNUP_ANCHOR_ID = "workshop-signup";

export const WORKSHOP_HONEYPOT_FIELD = "company_website";

export const WORKSHOP_STARTED_AT_FIELD = "startedAt";

/** Refuse submits that arrive faster than a person can fill the form. */
export const WORKSHOP_MIN_FILL_MS = 4_000;

export const WORKSHOP_CHALLENGE_IDS = [
  "members-rarely-vote",
  "preparing-the-board",
  "board-and-management",
  "committees-unsure",
  "disagreement",
  "big-change",
  "new-directors",
  "co-op-principles",
  "something-else",
] as const;

export type WorkshopChallengeId = (typeof WORKSHOP_CHALLENGE_IDS)[number];

export const WORKSHOP_ORGANIZATION_KINDS = [
  "credit-union",
  "mutual",
  "consumer-coop",
  "utility-coop",
  "agricultural-coop",
  "housing-coop",
  "worker-coop",
  "league",
  "volunteer",
  "something-else",
] as const;

export type WorkshopOrganizationKind = (typeof WORKSHOP_ORGANIZATION_KINDS)[number];

export const WORKSHOP_MEMBER_COUNTS = [
  "under-1000",
  "1000-10000",
  "10000-100000",
  "100000-1000000",
  "over-1000000",
  "not-sure",
] as const;

export type WorkshopMemberCount = (typeof WORKSHOP_MEMBER_COUNTS)[number];

export const WORKSHOP_ROLES = [
  "board",
  "executive",
  "staff",
  "member",
  "something-else",
] as const;

export type WorkshopRole = (typeof WORKSHOP_ROLES)[number];

const LARGE_MEMBER_COUNTS = new Set<WorkshopMemberCount>([
  "1000-10000",
  "10000-100000",
  "100000-1000000",
  "over-1000000",
]);

export type WorkshopFieldErrorCode = "required" | "invalid" | "tooLong";

export type WorkshopFieldErrors = Partial<
  Record<
    | "challenges"
    | "challengeOther"
    | "unspokenQuestion"
    | "organizationName"
    | "organizationKind"
    | "memberCount"
    | "contactName"
    | "email"
    | "role",
    WorkshopFieldErrorCode
  >
>;

export interface WorkshopFormValues {
  challenges: string[];
  challengeOther: string;
  unspokenQuestion: string;
  organizationName: string;
  organizationKind: string;
  memberCount: string;
  contactName: string;
  email: string;
  role: string;
  sourcePage: string;
  sourceUrl: string;
}

export const EMPTY_WORKSHOP_FORM_VALUES: WorkshopFormValues = {
  challenges: [],
  challengeOther: "",
  unspokenQuestion: "",
  organizationName: "",
  organizationKind: "",
  memberCount: "",
  contactName: "",
  email: "",
  role: "",
  sourcePage: "/workshops",
  sourceUrl: "",
};

const CHALLENGE_SET = new Set<string>(WORKSHOP_CHALLENGE_IDS);
const KIND_SET = new Set<string>(WORKSHOP_ORGANIZATION_KINDS);
const MEMBER_SET = new Set<string>(WORKSHOP_MEMBER_COUNTS);
const ROLE_SET = new Set<string>(WORKSHOP_ROLES);

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string");
  }
  if (typeof value === "string" && value.trim().length > 0) {
    return [value];
  }
  return [];
}

/** The form's answers, tidied the same way in the browser and on the server. */
export function readWorkshopFormValues(
  record: Record<string, unknown>,
): WorkshopFormValues {
  const challenges = [
    ...new Set(asStringList(record.challenges).map((item) => item.trim())),
  ].filter((item) => CHALLENGE_SET.has(item));

  return {
    challenges,
    challengeOther: asString(record.challengeOther).trim().slice(0, 200),
    unspokenQuestion: asString(record.unspokenQuestion).trim(),
    organizationName: asString(record.organizationName).trim(),
    organizationKind: asString(record.organizationKind).trim(),
    memberCount: asString(record.memberCount).trim(),
    contactName: asString(record.contactName).trim(),
    email: asString(record.email).trim().toLowerCase(),
    role: asString(record.role).trim(),
    sourcePage: asString(record.sourcePage).trim() || "/workshops",
    sourceUrl: asString(record.sourceUrl).trim().slice(0, 2000),
  };
}

export function checkWorkshopFormValues(
  values: WorkshopFormValues,
): WorkshopFieldErrors {
  const fieldErrors: WorkshopFieldErrors = {};

  if (values.challenges.length === 0) fieldErrors.challenges = "required";
  if (
    values.challenges.includes("something-else") &&
    values.challengeOther.length === 0
  ) {
    fieldErrors.challengeOther = "required";
  }
  if (values.unspokenQuestion.length > 1000) fieldErrors.unspokenQuestion = "tooLong";
  if (values.organizationName.length === 0) fieldErrors.organizationName = "required";
  else if (values.organizationName.length > 150) fieldErrors.organizationName = "tooLong";
  if (!KIND_SET.has(values.organizationKind)) fieldErrors.organizationKind = "required";
  if (!MEMBER_SET.has(values.memberCount)) fieldErrors.memberCount = "required";
  if (values.contactName.length === 0) fieldErrors.contactName = "required";
  else if (values.contactName.length > 100) fieldErrors.contactName = "tooLong";
  if (values.email.length === 0 || !EMAIL_PATTERN.test(values.email) || values.email.length > 254) {
    fieldErrors.email = values.email.length === 0 ? "required" : "invalid";
  }
  if (values.role.length > 0 && !ROLE_SET.has(values.role)) fieldErrors.role = "invalid";

  return fieldErrors;
}

/** The words under a field with an error, `undefined` for a field without one. */
export function workshopErrorText(
  fieldErrors: WorkshopFieldErrors,
  key: keyof WorkshopFieldErrors,
  words: Record<keyof WorkshopFieldErrors | "emailInvalid", string>,
): string | undefined {
  const code = fieldErrors[key];
  if (!code) return undefined;
  return key === "email" && code === "invalid"
    ? words.emailInvalid
    : words[key];
}

export interface WorkshopRouteSuggestion {
  /** True when the organization has 1,000 members or more. Never a price. */
  largeOrganization: boolean;
  /** Inbox note. Names the next conversation, never a fee. */
  note: string;
}

export function isLargeMemberCount(memberCount: string): boolean {
  return LARGE_MEMBER_COUNTS.has(memberCount as WorkshopMemberCount);
}

/**
 * Inbox routing. Volunteer-run groups go to the kit. Organizations of 1,000
 * members or more are flagged large and go to the facilitator lead. Leagues
 * go to a partnership call. Everyone else gets the one-page brief.
 */
export function suggestWorkshopRoute(input: {
  organizationKind: string;
  memberCount: string;
}): WorkshopRouteSuggestion {
  if (input.organizationKind === "volunteer") {
    return {
      largeOrganization: false,
      note: "Volunteer-run group: send the kit and office hours.",
    };
  }

  if (isLargeMemberCount(input.memberCount)) {
    return {
      largeOrganization: true,
      note: "Large organization: call with the facilitator lead.",
    };
  }

  if (input.organizationKind === "league") {
    return {
      largeOrganization: false,
      note: "League, association or co-op developer: partnership call.",
    };
  }

  return {
    largeOrganization: false,
    note: "Send the one-page brief, then offer a call.",
  };
}
