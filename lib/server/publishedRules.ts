import type { Prisma } from "@prisma/client";
import {
  LISTED_PUBLISHED_RULE_WHERE,
  canReadPublishedRule,
  isListedPublishedRule,
  type RuleVisibility,
} from "../publishedRuleAccess";
import { communityLogoUrl } from "../create/communityLogoUrl";
import {
  withoutPickedPlace,
  withoutTypeAndPlace,
} from "../create/publishedRuleAnalytics";
import { withoutLibraryWordingRecord } from "../create/finishedCardWording";
import { withoutHowToSuggestChanges } from "../create/howToSuggestChanges";
import { withoutExtraSections } from "../create/withoutExtraSections";
import { readableSurfaceColor } from "../create/previewSurfaceColor";
import type { RuleAgreement } from "../ruleAgreement";
import { prisma } from "./db";
import { isDatabaseConfigured } from "./env";
import { rateLimitCoolingDown, rateLimitKey } from "./rateLimit";
import {
  RULE_READER_SELECT,
  logPrivilegedRuleRead,
  ruleReadAccess,
} from "./ruleAccess";
import type { SessionUser } from "./session";

/**
 * Public fields safe to expose via readable rule detail surfaces
 * (`GET /api/rules/[id]` and `/rules/[id]` / `/r/[shareSlug]`).
 * `userId` and `claimTokenHash` stay server-side; callers get
 * {@link PublicPublishedRule.isListed} instead.
 */
const PUBLISHED_RULE_PUBLIC_SELECT = {
  id: true,
  title: true,
  summary: true,
  document: true,
  createdAt: true,
  updatedAt: true,
} as const;

export type PublicPublishedRule = {
  id: string;
  title: string;
  summary: string | null;
  document: unknown;
  createdAt: Date;
  updatedAt: Date;
  /** True only for public-and-featured Rules. */
  isListed: boolean;
};

export type ReadablePublishedRule = {
  rule: PublicPublishedRule;
  viewerIsOwner: boolean;
  /** Accepted stakeholder (`userId` on the invite row), and not the owner. */
  viewerIsInvited: boolean;
  visibility: RuleVisibility;
  shareSlug: string | null;
  /** Set only for the owner. Anyone can open a featured Rule, so never widen this. */
  ownerEmail?: string | null;
  /** False for a Rule from the seed: nobody is there to say when it was agreed. */
  hasMaker: boolean;
  agreement: RuleAgreement;
};

const RULE_ACCESS_SELECT = {
  ...PUBLISHED_RULE_PUBLIC_SELECT,
  ...RULE_READER_SELECT,
  shareSlug: true,
  agreementRecordedAt: true,
  agreementDate: true,
  agreementHow: true,
  agreementChanged: true,
  user: { select: { email: true } },
} as const;

export function toAgreement(row: {
  agreementRecordedAt: Date | null;
  agreementDate: string | null;
  agreementHow: string | null;
  agreementChanged: boolean;
}): RuleAgreement {
  return {
    recorded: row.agreementRecordedAt != null,
    date: row.agreementDate,
    how: row.agreementHow,
    changed: row.agreementChanged,
  };
}

function toPublicRule(row: {
  id: string;
  title: string;
  summary: string | null;
  document: unknown;
  createdAt: Date;
  updatedAt: Date;
  visibility: RuleVisibility;
}): PublicPublishedRule {
  return {
    id: row.id,
    title: row.title,
    summary: row.summary,
    document: withoutHowToSuggestChanges(
      withoutExtraSections(withoutPickedPlace(row.document)),
    ),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    isListed: isListedPublishedRule({ visibility: row.visibility }),
  };
}

/** The document as anyone but its owner may receive it. */
function documentForReader<T>(document: T): T {
  return withoutTypeAndPlace(
    withoutExtraSections(
      withoutPickedPlace(
        withoutLibraryWordingRecord(withoutHowToSuggestChanges(document)),
      ),
    ),
  );
}

async function resolveAccessForRow(opts: {
  row: {
    id: string;
    title: string;
    summary: string | null;
    document: unknown;
    createdAt: Date;
    updatedAt: Date;
    userId: string | null;
    claimTokenHash: string | null;
    visibility: RuleVisibility;
    shareSlug: string | null;
    deletingSince?: Date | null;
    agreementRecordedAt: Date | null;
    agreementDate: string | null;
    agreementHow: string | null;
    agreementChanged: boolean;
    user: { email: string } | null;
    stakeholders: Array<{ email: string; userId: string | null }>;
  };
  viaShareSlug: boolean;
  user: SessionUser | null;
  requestPath: string;
}): Promise<ReadablePublishedRule | null> {
  const { row, viaShareSlug, user, requestPath } = opts;
  const access = await ruleReadAccess(row, user, viaShareSlug);
  if (!canReadPublishedRule(access)) return null;
  await logPrivilegedRuleRead(row.id, access, requestPath);
  const signedInOwner = user != null && row.userId === user.id;
  const guestStillHoldsUnclaimedRule =
    access.holdsGuestClaim && row.userId == null;
  const viewerIsOwner = signedInOwner || guestStillHoldsUnclaimedRule;
  return {
    // Only the owner edits and republishes, which is all the record is for.
    rule: toPublicRule(
      viewerIsOwner
        ? row
        : { ...row, document: documentForReader(row.document) },
    ),
    viewerIsOwner,
    viewerIsInvited:
      user != null &&
      access.invitedUserIds.includes(user.id) &&
      !viewerIsOwner,
    visibility: row.visibility,
    shareSlug: row.shareSlug,
    ...(viewerIsOwner
      ? { ownerEmail: row.user?.email.trim().toLowerCase() ?? null }
      : {}),
    hasMaker: row.userId != null || row.claimTokenHash != null,
    agreement: toAgreement(row),
  };
}

/**
 * Fetch a published rule the viewer is allowed to read.
 *
 * Lookup is by internal id unless `viaShareSlug` is set. Pass `lookup: "id"`
 * when the caller already has the Rule id but link visitors should still
 * count as readers (file URLs on a shared Rule). Shared-by-link strangers
 * opening the Rule itself must use the rotating slug so turning the link off
 * invalidates it. Returns `null` for missing rows, denied readers, and failed
 * lookups — callers render the same 404 as a missing Rule. With
 * `throwOnFailedLookup` a failed lookup throws instead, for callers that act on
 * a Rule being gone and for pages, which would say a Rule does not exist.
 * Throws when a named admin's visit cannot be logged, so callers show an error
 * instead of the Rule.
 */
export const SHARE_LOOKUP_MISS_INTERVAL_MS = 1_000;

export async function getReadablePublishedRule(opts: {
  idOrSlug: string;
  user: SessionUser | null;
  viaShareSlug: boolean;
  requestPath: string;
  lookup?: "id" | "shareSlug";
  throwOnFailedLookup?: boolean;
  /** Client IP (or similar) used to slow failed `/r/{slug}` guesses. */
  failedLookupKey?: string;
}): Promise<ReadablePublishedRule | null> {
  if (!isDatabaseConfigured()) return null;
  const idOrSlug = opts.idOrSlug.trim();
  if (idOrSlug.length === 0) return null;
  const lookup = opts.lookup ?? (opts.viaShareSlug ? "shareSlug" : "id");
  const missKey =
    lookup === "shareSlug" && opts.failedLookupKey
      ? `share-lookup-miss:${opts.failedLookupKey}`
      : null;
  if (
    missKey &&
    rateLimitCoolingDown(missKey, SHARE_LOOKUP_MISS_INTERVAL_MS)
  ) {
    return null;
  }
  let row;
  try {
    row =
      lookup === "shareSlug"
        ? await prisma.publishedRule.findUnique({
            where: { shareSlug: idOrSlug },
            select: RULE_ACCESS_SELECT,
          })
        : await prisma.publishedRule.findUnique({
            where: { id: idOrSlug },
            select: RULE_ACCESS_SELECT,
          });
  } catch (error) {
    if (opts.throwOnFailedLookup) throw error;
    return null;
  }
  if (!row) {
    if (missKey) rateLimitKey(missKey, SHARE_LOOKUP_MISS_INTERVAL_MS);
    return null;
  }
  return resolveAccessForRow({
    row,
    viaShareSlug: opts.viaShareSlug,
    user: opts.user,
    requestPath: opts.requestPath,
  });
}

/** Metadata for signed-in “my rules” profile list (no full `document` JSON). */
const PUBLISHED_RULE_OWNER_LIST_SELECT = {
  id: true,
  title: true,
  summary: true,
  createdAt: true,
  updatedAt: true,
} as const;

export type OwnerPublishedRuleListItem = {
  id: string;
  title: string;
  summary: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type OwnedOrInvitedRuleListItem = OwnerPublishedRuleListItem & {
  logoUrl: string | null;
  /** `null` for a Rule finished before colors were saved. */
  surfaceColor: string | null;
};

const PROFILE_RULE_SELECT = {
  ...PUBLISHED_RULE_OWNER_LIST_SELECT,
  document: true,
} as const;

/** Profile shows only the logo and color, so the rest of the document stays on the server. */
function withLogoAndColor({
  document,
  ...item
}: OwnerPublishedRuleListItem & {
  document: Prisma.JsonValue;
}): OwnedOrInvitedRuleListItem {
  const saved =
    document !== null &&
    typeof document === "object" &&
    !Array.isArray(document)
      ? document
      : null;
  return {
    ...item,
    logoUrl: communityLogoUrl(saved?.communityAvatarUrl),
    surfaceColor: readableSurfaceColor(saved?.surfaceColor) ?? null,
  };
}

/**
 * Public catalog of listed published rules (**most recently updated first**,
 * then stable `id` tie-break). Only public-and-featured rows.
 * Returns `null` when the database is not configured or the query throws.
 */
export async function listListedPublishedRules(
  take: number,
): Promise<OwnerPublishedRuleListItem[] | null> {
  if (!isDatabaseConfigured()) return null;
  const clamped = Math.min(Math.max(0, take), 100);
  if (clamped === 0) return [];
  try {
    return await prisma.publishedRule.findMany({
      where: LISTED_PUBLISHED_RULE_WHERE,
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      take: clamped,
      select: PUBLISHED_RULE_OWNER_LIST_SELECT,
    });
  } catch {
    return null;
  }
}

/** `undefined`, which Prisma reads as no limit, when `take` is `null`. */
function listCap(take: number | null): number | undefined {
  return take === null ? undefined : Math.min(Math.max(0, take), 100);
}

/** Which Rules Profile lists, here and where its cards are only counted. */
export const ownedRuleWhere = (userId: string) =>
  ({ userId }) satisfies Prisma.PublishedRuleWhereInput;
export const invitedReaderWhere = (userId: string) =>
  ({ userId }) satisfies Prisma.RuleStakeholderWhereInput;

/**
 * Lists published rules owned by the given user (**most recently updated first**,
 * then stable `id` tie-break).
 * Returns `null` when the database is not configured or the query throws.
 */
export async function listPublishedRulesForUser(
  userId: string,
  take: number | null,
): Promise<OwnedOrInvitedRuleListItem[] | null> {
  if (!isDatabaseConfigured()) return null;
  if (typeof userId !== "string" || userId.trim() === "") return null;
  const clamped = listCap(take);
  if (clamped === 0) return [];
  try {
    const rows = await prisma.publishedRule.findMany({
      where: ownedRuleWhere(userId),
      orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
      take: clamped,
      select: PROFILE_RULE_SELECT,
    });
    return rows.map(withLogoAndColor);
  } catch {
    return null;
  }
}

export type ProfileRuleListItem = OwnedOrInvitedRuleListItem & {
  role: "owner" | "stakeholder";
};

/**
 * Published rules the user can access as an **accepted** stakeholder (`userId` set).
 * Same metadata shape as {@link listPublishedRulesForUser}; no `document`.
 */
export async function listStakeholderRulesForUser(
  userId: string,
  take: number | null,
): Promise<OwnedOrInvitedRuleListItem[] | null> {
  if (!isDatabaseConfigured()) return null;
  if (typeof userId !== "string" || userId.trim() === "") return null;
  const clamped = listCap(take);
  if (clamped === 0) return [];
  try {
    const rows = await prisma.ruleStakeholder.findMany({
      where: invitedReaderWhere(userId),
      // Invited again at a new address, an account has two rows on one Rule.
      distinct: ["ruleId"],
      take: clamped,
      orderBy: [{ rule: { updatedAt: "desc" } }, { id: "asc" }],
      select: {
        rule: { select: PROFILE_RULE_SELECT },
      },
    });
    return rows.map((r) => withLogoAndColor(r.rule));
  } catch {
    return null;
  }
}

/**
 * Profile list: owned rules plus stakeholder access, **owner wins** if both,
 * sorted by `updatedAt` desc (then `id`). `null` lists every Rule: Delete your
 * account offers its exports from this list, and a Rule missing from it would
 * be deleted without one.
 */
export async function listProfileRulesForUser(
  userId: string,
  take: number | null,
): Promise<ProfileRuleListItem[] | null> {
  const cap = listCap(take);
  if (cap === 0) return [];
  /** Merge then slice so ordering is global by `updatedAt`. */
  const fetchCap = cap === undefined ? null : 100;
  const [owned, stakeholderRules] = await Promise.all([
    listPublishedRulesForUser(userId, fetchCap),
    listStakeholderRulesForUser(userId, fetchCap),
  ]);
  if (owned === null || stakeholderRules === null) return null;
  const ownerIds = new Set(owned.map((r) => r.id));
  const stakeholderOnly = stakeholderRules.filter((r) => !ownerIds.has(r.id));
  const combined: ProfileRuleListItem[] = [
    ...owned.map((r) => ({ ...r, role: "owner" as const })),
    ...stakeholderOnly.map((r) => ({
      ...r,
      role: "stakeholder" as const,
    })),
  ];
  combined.sort((a, b) => {
    const t = b.updatedAt.getTime() - a.updatedAt.getTime();
    if (t !== 0) return t;
    return a.id.localeCompare(b.id);
  });
  return combined.slice(0, cap);
}

export type StakeholderInviteView = {
  ruleId: string;
  title: string;
  summary: string | null;
  document: Record<string, unknown>;
  updatedAt: string;
  inviterEmail: string | null;
  ownerEmail: string | null;
  visibility: RuleVisibility;
  /** The owner deleted it, and this person's PDF is on its way. */
  isBeingDeleted: boolean;
  agreement: RuleAgreement;
};

/**
 * Published rule an accepted stakeholder may read with invited chrome.
 * `userId` is set only after the invite link is used. A failed lookup throws, so
 * the page shows an error instead of saying the Rule is gone.
 */
export async function getAcceptedStakeholderInviteView(opts: {
  userId: string;
  ruleId: string;
}): Promise<StakeholderInviteView | null> {
  if (!isDatabaseConfigured()) return null;
  const userId = opts.userId.trim();
  const ruleId = opts.ruleId.trim();
  if (userId.length === 0 || ruleId.length === 0) return null;
  const row = await prisma.ruleStakeholder.findFirst({
    where: { ruleId, userId },
    select: {
      invitedBy: { select: { email: true } },
      rule: {
        select: {
          id: true,
          title: true,
          summary: true,
          document: true,
          updatedAt: true,
          visibility: true,
          deletingSince: true,
          agreementRecordedAt: true,
          agreementDate: true,
          agreementHow: true,
          agreementChanged: true,
          user: { select: { email: true } },
        },
      },
    },
  });
  if (!row) return null;
  const document =
    row.rule.document !== null &&
    typeof row.rule.document === "object" &&
    !Array.isArray(row.rule.document)
      ? (row.rule.document as Record<string, unknown>)
      : {};
  return {
    ruleId: row.rule.id,
    title: row.rule.title,
    summary: row.rule.summary,
    document: documentForReader(document),
    updatedAt: row.rule.updatedAt.toISOString(),
    inviterEmail: row.invitedBy?.email ?? null,
    ownerEmail: row.rule.user?.email.trim().toLowerCase() ?? null,
    visibility: row.rule.visibility,
    isBeingDeleted: row.rule.deletingSince != null,
    agreement: toAgreement(row.rule),
  };
}
