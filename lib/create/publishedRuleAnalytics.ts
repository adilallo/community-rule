import type { CreateFlowState } from "../../app/(app)/create/types";
import { KINDS, type Kind } from "./deckTypes";
import { groupAnswersFromCreateFlowState } from "./groupAnswers";

const LOCATION_MAX = 200;

function isKind(value: string): value is Kind {
  return (KINDS as readonly string[]).includes(value);
}

function trimmedLocation(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  const trimmed = raw.trim().replace(/\s+/g, " ");
  if (trimmed.length === 0) return undefined;
  return trimmed.slice(0, LOCATION_MAX);
}

/** Place and catalog group type stored on a finished Rule for launch counts. */
export function publishedRuleAnalyticsFromState(state: CreateFlowState): {
  communityLocation?: string;
  orgType?: Kind;
} {
  const communityLocation = trimmedLocation(state.communityLocation);
  const answers = groupAnswersFromCreateFlowState(state);
  const orgType = answers.mainKind ?? answers.otherKinds?.[0];
  return {
    ...(communityLocation ? { communityLocation } : {}),
    ...(orgType ? { orgType } : {}),
  };
}

export function publishedRuleAnalyticsFromDocument(document: unknown): {
  communityLocation: string | null;
  orgType: string | null;
} {
  if (!document || typeof document !== "object" || Array.isArray(document)) {
    return { communityLocation: null, orgType: null };
  }
  const row = document as Record<string, unknown>;
  const communityLocation = trimmedLocation(row.communityLocation) ?? null;
  const orgTypeRaw = typeof row.orgType === "string" ? row.orgType.trim() : "";
  const orgType = isKind(orgTypeRaw) ? orgTypeRaw : null;
  return { communityLocation, orgType };
}

/**
 * A Duplicate made before copies were marked. Duplicate copies the document but
 * not the type and place columns, and every other write fills those from the
 * document. A save fills them too, so ask before saving.
 */
export function isOlderDuplicate(stored: {
  orgType: string | null;
  communityLocation: string | null;
  document: unknown;
}): boolean {
  if (stored.orgType !== null || stored.communityLocation !== null) {
    return false;
  }
  const { orgType, communityLocation } = publishedRuleAnalyticsFromDocument(
    stored.document,
  );
  return orgType !== null || communityLocation !== null;
}

/**
 * The edit flow opens a finished Rule without its type and place, so a save
 * that leaves them out has not cleared them. Without this, every edit would
 * drop the Rule out of its cell in the launch counts.
 */
export function keepStoredTypeAndPlace(
  document: Record<string, unknown>,
  storedDocument: unknown,
): Record<string, unknown> {
  const sent = publishedRuleAnalyticsFromDocument(document);
  const stored = publishedRuleAnalyticsFromDocument(storedDocument);
  const orgType = sent.orgType ?? stored.orgType;
  const communityLocation = sent.communityLocation ?? stored.communityLocation;
  return {
    ...document,
    ...(orgType ? { orgType } : {}),
    ...(communityLocation ? { communityLocation } : {}),
  };
}

/**
 * The picked place has a column of its own, filled by the server and sent to no
 * browser, not even the owner's. A request can still put one in the document,
 * where every reader of the Rule would receive it.
 */
export function withoutPickedPlace<T>(document: T): T {
  if (
    !document ||
    typeof document !== "object" ||
    !("communityPlace" in document)
  ) {
    return document;
  }
  const copy = { ...document } as Record<string, unknown>;
  delete copy.communityPlace;
  return copy as T;
}

/**
 * They are for the launch counts. No page shows them and the person was not
 * told that readers receive them, so only the owner may.
 */
export function withoutTypeAndPlace<T>(document: T): T {
  if (
    !document ||
    typeof document !== "object" ||
    !("orgType" in document || "communityLocation" in document)
  ) {
    return document;
  }
  const copy = { ...document } as Record<string, unknown>;
  delete copy.orgType;
  delete copy.communityLocation;
  return copy as T;
}
