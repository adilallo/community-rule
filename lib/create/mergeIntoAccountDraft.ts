import type {
  CommunityStructureChipSnapshotRow,
  CreateFlowState,
} from "../../app/(app)/create/types";
import { withBusinessOrNonprofit } from "./businessOrNonprofit";
import { MAX_SELECTED_CORE_VALUES } from "./coreValueChipFacet";
import { draftDescription } from "./draftDescription";
import { invitedPeople } from "./parseInviteEmails";
import {
  MAX_STAKEHOLDER_EMAILS,
  MAX_UNINVITED_EMAILS,
} from "./stakeholderLimits";

type Rows = CommunityStructureChipSnapshotRow[];

/** They name one draft's save and its finish, so they never move to another. */
const OWN_FIELDS = new Set(["serverDraftRevision", "lastFinish"]);

/** One answer only, so the account's pick makes way for the one made here. */
const SINGLE_ANSWER_FIELDS = new Set([
  "selectedCommunitySizeIds",
  "selectedMaturityIds",
]);

/**
 * Joining two lists goes no further than a person could pick. A list that is
 * longer already, such as one from a copied Rule, keeps its length.
 */
const LIST_LIMITS: Record<string, number> = {
  selectedCoreValueIds: MAX_SELECTED_CORE_VALUES,
};

/** A yes on either side stands: the page showed no yes that could be undone. */
const YES_FIELDS = new Set(["setupTraits", "methodSectionsPinCommitted"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function union(first: readonly string[], second: readonly string[]): string[] {
  return [...new Set([...first, ...second])];
}

/** Cut apart, or a refused address could push out someone to invite. */
function joinInvites(
  page: readonly string[],
  account: readonly string[],
  ownerEmail: string | undefined,
): string[] {
  const normal = (email: string) => email.trim().toLowerCase();
  const all = union(page.map(normal), account.map(normal));
  const people = new Set(invitedPeople(all, ownerEmail));
  const others = all.filter((email) => !people.has(email));
  const kept = new Set([
    ...[...people].slice(0, MAX_STAKEHOLDER_EMAILS),
    ...others.slice(0, MAX_UNINVITED_EMAILS),
  ]);
  return all.filter((email) => kept.has(email));
}

function mergeRows(
  account: Rows | undefined,
  page: Rows | undefined,
  selectedIds: readonly string[],
): Rows | undefined {
  if (!account && !page) return undefined;
  const byId = new Map<string, CommunityStructureChipSnapshotRow>();
  for (const row of [...(account ?? []), ...(page ?? [])])
    byId.set(row.id, row);
  return [...byId.values()].map((row) =>
    row.state === "custom"
      ? row
      : {
          ...row,
          state: selectedIds.includes(row.id) ? "selected" : "unselected",
        },
  );
}

/** `selectedOrganizationTypeIds` is empty without a main kind, the rows are not. */
function otherKindIds(state: CreateFlowState): string[] {
  const rows = state.communityStructureChipSnapshots?.otherOrganizationTypes;
  return rows
    ? rows.filter((row) => row.state === "selected").map((row) => row.id)
    : (state.selectedOrganizationTypeIds ?? []).slice(1);
}

function mergeCommunityKinds(
  account: CreateFlowState,
  page: CreateFlowState,
  merged: CreateFlowState,
): void {
  const mainId =
    page.selectedOrganizationTypeIds?.[0] ??
    account.selectedOrganizationTypeIds?.[0];
  const otherIds = union(otherKindIds(account), otherKindIds(page));
  if (mainId) {
    merged.selectedOrganizationTypeIds = union([mainId], otherIds);
  }

  const accountRows = account.communityStructureChipSnapshots;
  const pageRows = page.communityStructureChipSnapshots;
  if (!accountRows && !pageRows) return;
  const groups = {
    organizationTypes: mainId ? [mainId] : [],
    otherOrganizationTypes: otherIds,
    scale: merged.selectedScaleIds ?? [],
    maturity: merged.selectedMaturityIds ?? [],
  };
  merged.communityStructureChipSnapshots = Object.fromEntries(
    Object.entries(groups).flatMap(([group, selectedIds]) => {
      const key = group as keyof typeof groups;
      const rows = mergeRows(accountRows?.[key], pageRows?.[key], selectedIds);
      return rows ? [[key, rows]] : [];
    }),
  );
}

function mergeCoreValues(
  account: CreateFlowState,
  page: CreateFlowState,
  merged: CreateFlowState,
): void {
  const pickedHere = page.selectedCoreValueIds ?? [];
  const rows = mergeRows(
    account.coreValuesChipsSnapshot,
    page.coreValuesChipsSnapshot,
    merged.selectedCoreValueIds ?? [],
  );
  if (rows) merged.coreValuesChipsSnapshot = rows;
  // These have a storage key of their own and can be older than the draft, so
  // only a value picked here brings its words along.
  const details = page.coreValueDetailsByChipId;
  if (details) {
    merged.coreValueDetailsByChipId = {
      ...details,
      ...account.coreValueDetailsByChipId,
      ...Object.fromEntries(
        Object.entries(details).filter(([id]) => pickedHere.includes(id)),
      ),
    };
  }
}

function mergeField(key: string, account: unknown, page: unknown): unknown {
  if (page === undefined || page === null) return account;
  if (account === undefined || account === null) return page;
  if (typeof page === "string") return page.trim() === "" ? account : page;
  if (Array.isArray(page) && Array.isArray(account)) {
    if (page.length === 0) return account;
    const isIdList = [...page, ...account].every((x) => typeof x === "string");
    if (!isIdList || SINGLE_ANSWER_FIELDS.has(key)) return page;
    const limit = LIST_LIMITS[key] ?? Infinity;
    return union(page as string[], account as string[]).slice(
      0,
      Math.max(limit, page.length, account.length),
    );
  }
  if (isRecord(page) && isRecord(account)) {
    if (!YES_FIELDS.has(key)) return { ...account, ...page };
    return Object.fromEntries(
      union(Object.keys(account), Object.keys(page)).map((name) => [
        name,
        account[name] === true || page[name] === true,
      ]),
    );
  }
  return page;
}

/**
 * The account's draft with what a person answered before it arrived on top.
 * The page showed none of the saved answers, so a missing or emptied one there
 * is not a wish to remove it. The owner's address takes no invitation's place.
 */
export function mergeIntoAccountDraft(
  account: CreateFlowState,
  page: CreateFlowState,
  ownerEmail?: string,
): CreateFlowState {
  const merged: CreateFlowState = { ...account };
  for (const [key, value] of Object.entries(page)) {
    if (OWN_FIELDS.has(key)) continue;
    const next = mergeField(key, account[key], value);
    if (next !== undefined) merged[key] = next;
  }
  if (page.stakeholderEmails?.length && account.stakeholderEmails?.length) {
    merged.stakeholderEmails = joinInvites(
      page.stakeholderEmails,
      account.stakeholderEmails,
      ownerEmail,
    );
  }
  // The account's words can be in `summary` alone, and an emptied
  // `communityContext` beside them would count as the description.
  if (page.communityContext?.trim() === "" && draftDescription(account)) {
    merged.communityContext = account.communityContext;
    merged.summary = account.summary;
  }
  mergeCommunityKinds(account, page, merged);
  mergeCoreValues(account, page, merged);

  // The page picks a color itself when it finds none in the draft.
  if (account.previewSurfaceColor) {
    merged.previewSurfaceColor = account.previewSurfaceColor;
  }
  // A new logo's name with the old logo's address would show the old picture.
  if (page.communityAvatarFileName && !page.communityAvatarUrl) {
    delete merged.communityAvatarUrl;
  }
  // Only a finished Rule can hold both kinds still, and it keeps them.
  return [account, page].some((side) => withBusinessOrNonprofit(side) !== side)
    ? merged
    : withBusinessOrNonprofit(merged);
}
