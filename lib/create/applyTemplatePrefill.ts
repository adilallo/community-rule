import type {
  CommunityStructureChipSnapshotRow,
  CreateFlowState,
} from "../../app/(app)/create/types";
import coreValuesMessages from "../../messages/en/create/customRule/coreValues.json";
import {
  assignTemplateMethodSlugsToPrefill,
  templateCategoryToFacetGroupKey,
} from "./customRuleFacets";
import { placeOf } from "./communityPlace";
import { decisionApproachScopeForPublish } from "./decisionApproachKeyResources";
import type { DeckId } from "./deckTypes";
import {
  methodFromTemplateTitle,
  methodSlugFromTitle,
} from "./methodSlugFromTitle";
import {
  communicationPresetFor,
  conflictManagementPresetFor,
  coreValuePresetFor,
  decisionApproachPresetFor,
  membershipPresetFor,
} from "./finalReviewChipPresets";
import { methodSectionsPinsForHydratedSelections } from "./publishedDocumentToCreateFlowState";
import {
  templateChipsForSlug,
  type TemplateChipSet,
} from "./templatePath";

type TemplateEntry = { title: unknown };
type TemplateSection = { categoryName: unknown; entries: unknown };

function isTemplateSection(x: unknown): x is TemplateSection {
  if (!x || typeof x !== "object") return false;
  const o = x as Record<string, unknown>;
  return typeof o.categoryName === "string" && Array.isArray(o.entries);
}

function entryTitles(entries: unknown): string[] {
  if (!Array.isArray(entries)) return [];
  const out: string[] = [];
  for (const raw of entries) {
    if (!raw || typeof raw !== "object") continue;
    const title = (raw as TemplateEntry).title;
    if (typeof title !== "string") continue;
    const trimmed = title.trim();
    if (trimmed.length > 0) out.push(trimmed);
  }
  return out;
}

/** Normalise a Figma template category header ("Decision-making") for matching. */
function normaliseCategoryKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z]+/g, "");
}

/** Preset core values keyed by the stable id in `coreValues.json`. */
type CorePresetRow = { id: string; label: string };
const CORE_VALUE_PRESETS: readonly CorePresetRow[] = (() => {
  const raw = (coreValuesMessages as { values: unknown }).values;
  if (!Array.isArray(raw)) return [];
  const out: CorePresetRow[] = [];
  for (const value of raw) {
    if (!value || typeof value !== "object") continue;
    const row = value as { id?: unknown; label?: unknown };
    if (typeof row.id !== "string" || typeof row.label !== "string") continue;
    out.push({ id: row.id, label: row.label });
  }
  return out;
})();

function buildCoreValuePrefill(
  titles: readonly string[],
): Pick<CreateFlowState, "selectedCoreValueIds" | "coreValuesChipsSnapshot"> {
  const wantedByLower = new Map<string, string>();
  for (const t of titles) wantedByLower.set(t.toLowerCase(), t);

  const selected: string[] = [];
  const snapshot: CommunityStructureChipSnapshotRow[] = [];

  for (const preset of CORE_VALUE_PRESETS) {
    const isSelected = wantedByLower.delete(preset.label.toLowerCase());
    snapshot.push({
      id: preset.id,
      label: preset.label,
      state: isSelected ? "selected" : "unselected",
    });
    if (isSelected) selected.push(preset.id);
  }

  // Any template labels not matching a preset ride along as custom chip rows
  // so templates authored with bespoke values still pre-select on the screen.
  for (const original of wantedByLower.values()) {
    const id = `template-cv-${methodSlugFromTitle(original) || snapshot.length}`;
    snapshot.push({ id, label: original, state: "selected" });
    selected.push(id);
  }

  return {
    selectedCoreValueIds: selected,
    coreValuesChipsSnapshot: snapshot,
  };
}

/**
 * Map a curated template `body` (DB shape — `sections[]` with `categoryName`
 * + `entries[].title`) to the `CreateFlowState` keys the Create Custom Rule
 * screens read for pre-selection. Used by the "Customize" handler on
 * `/create/review-template/[slug]` so clicking Customize drops the user into
 * the custom-rule flow with the template's chips already highlighted.
 *
 * Produces:
 * - `selectedCoreValueIds` + `coreValuesChipsSnapshot` — preset match by
 *   label; non-matching titles become custom chip rows so bespoke template
 *   values still appear selected.
 * - `selectedCommunicationMethodIds`, `selectedMembershipMethodIds`,
 *   `selectedDecisionApproachIds`, `selectedConflictManagementIds` — chip
 *   ids derived via {@link methodFromTemplateTitle}. An old title can name a
 *   card that now sits in another deck, so it is selected there.
 *
 * Returns an empty object for malformed bodies (no sections array).
 */
function prefillFromTemplateChips(slug: string): Partial<CreateFlowState> | null {
  const chips: TemplateChipSet | null = templateChipsForSlug(slug);
  if (!chips) return null;
  const selected = new Set(chips.coreValues);
  return {
    selectedCoreValueIds: [...chips.coreValues],
    coreValuesChipsSnapshot: CORE_VALUE_PRESETS.map((preset) => ({
      id: preset.id,
      label: preset.label,
      state: selected.has(preset.id) ? "selected" : "unselected",
    })),
    selectedDecisionApproachIds: [...chips.decisionApproaches],
    selectedMembershipMethodIds: [...chips.membership],
    selectedConflictManagementIds: [...chips.conflictManagement],
    selectedCommunicationMethodIds: [...chips.communication],
  };
}

export function buildTemplateCustomizePrefill(
  body: unknown,
  templateSlug?: string,
): Partial<CreateFlowState> {
  if (templateSlug) {
    const fromIds = prefillFromTemplateChips(templateSlug);
    if (fromIds) return fromIds;
  }
  if (!body || typeof body !== "object") return {};
  const sections = (body as { sections?: unknown }).sections;
  if (!Array.isArray(sections)) return {};

  const prefill: Partial<CreateFlowState> = {};
  const idsByDeck = new Map<DeckId, string[]>();

  for (const raw of sections) {
    if (!isTemplateSection(raw)) continue;
    const group = templateCategoryToFacetGroupKey(raw.categoryName as string);
    const titles = entryTitles(raw.entries);
    if (!group || titles.length === 0) continue;

    if (group === "coreValues") {
      Object.assign(prefill, buildCoreValuePrefill(titles));
      continue;
    }

    for (const title of titles) {
      const method = methodFromTemplateTitle(group, title);
      if (!method) continue;
      const ids = idsByDeck.get(method.deck) ?? [];
      if (!ids.includes(method.id)) ids.push(method.id);
      idsByDeck.set(method.deck, ids);
    }
  }
  for (const [deck, ids] of idsByDeck) {
    assignTemplateMethodSlugsToPrefill(prefill, normaliseCategoryKey(deck), ids);
  }

  return prefill;
}

/**
 * Values section only — delegates to {@link buildTemplateCustomizePrefill}
 * (same matching rules as Customize). Used by tests and any caller that
 * needs core-value snapshot seeding without method fields.
 */
export function buildCoreValuesPrefillFromTemplateBody(
  body: unknown,
): Partial<CreateFlowState> {
  const full = buildTemplateCustomizePrefill(body);
  if (full.selectedCoreValueIds === undefined) return {};
  return {
    selectedCoreValueIds: full.selectedCoreValueIds,
    coreValuesChipsSnapshot: full.coreValuesChipsSnapshot,
  };
}

/**
 * Catalog copy for each prefilled chip, so a template copy keeps the card
 * text instead of opening empty Generate-draft fields.
 */
export function templatePresetDetailsFromPrefill(
  prefill: Partial<CreateFlowState>,
  decisionScopes: TemplateChipSet["decisionScopes"] = {},
): Partial<CreateFlowState> {
  const communicationMethodDetailsById: NonNullable<
    CreateFlowState["communicationMethodDetailsById"]
  > = {};
  for (const id of prefill.selectedCommunicationMethodIds ?? []) {
    communicationMethodDetailsById[id] = communicationPresetFor(id);
  }
  const membershipMethodDetailsById: NonNullable<
    CreateFlowState["membershipMethodDetailsById"]
  > = {};
  for (const id of prefill.selectedMembershipMethodIds ?? []) {
    membershipMethodDetailsById[id] = membershipPresetFor(id);
  }
  const decisionApproachDetailsById: NonNullable<
    CreateFlowState["decisionApproachDetailsById"]
  > = {};
  for (const id of prefill.selectedDecisionApproachIds ?? []) {
    const preset = decisionApproachPresetFor(id);
    // Final review lists only selected scopes, while a finished Rule prints a
    // card's own scopes when none are selected. Select them so the two agree.
    decisionApproachDetailsById[id] = {
      ...preset,
      selectedApplicableScope: decisionApproachScopeForPublish(
        preset.applicableScope,
        decisionScopes[id] ?? [],
      ),
    };
  }
  const conflictManagementDetailsById: NonNullable<
    CreateFlowState["conflictManagementDetailsById"]
  > = {};
  for (const id of prefill.selectedConflictManagementIds ?? []) {
    conflictManagementDetailsById[id] = conflictManagementPresetFor(id);
  }
  const coreValueDetailsByChipId: NonNullable<
    CreateFlowState["coreValueDetailsByChipId"]
  > = {};
  for (const id of prefill.selectedCoreValueIds ?? []) {
    coreValueDetailsByChipId[id] = coreValuePresetFor(id);
  }
  return {
    communicationMethodDetailsById,
    membershipMethodDetailsById,
    decisionApproachDetailsById,
    conflictManagementDetailsById,
    coreValueDetailsByChipId,
  };
}

export function sectionsFromTemplateBody(
  body: unknown,
): Record<string, unknown>[] | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const sectionsRaw = (body as { sections?: unknown }).sections;
  if (!Array.isArray(sectionsRaw) || sectionsRaw.length === 0) return null;
  return sectionsRaw as Record<string, unknown>[];
}

export type TemplateApplyIdentity = {
  title?: string;
  communityContext?: string;
  communityLocation?: string;
  communityPlace?: CreateFlowState["communityPlace"];
  communityAvatarUrl?: string;
  communityAvatarFileName?: string;
  communitySaveEmail?: string;
  stakeholderEmails?: string[];
  inviteMessage?: string;
  previewSurfaceColor?: CreateFlowState["previewSurfaceColor"];
  serverDraftRevision?: string;
  selectedCommunitySizeIds?: string[];
  selectedOrganizationTypeIds?: string[];
  selectedScaleIds?: string[];
  selectedMaturityIds?: string[];
  setupTraits?: CreateFlowState["setupTraits"];
  communityStructureChipSnapshots?: CreateFlowState["communityStructureChipSnapshots"];
};

/** What a draft says about the community, as opposed to its agreements. */
export function communityAnswersFromState(
  state: CreateFlowState,
): TemplateApplyIdentity {
  return {
    title: state.title,
    communityContext: state.communityContext,
    communityLocation: state.communityLocation,
    communityPlace: state.communityPlace,
    communityAvatarUrl: state.communityAvatarUrl,
    communityAvatarFileName: state.communityAvatarFileName,
    communitySaveEmail: state.communitySaveEmail,
    stakeholderEmails: state.stakeholderEmails,
    inviteMessage: state.inviteMessage,
    previewSurfaceColor: state.previewSurfaceColor,
    serverDraftRevision: state.serverDraftRevision,
    selectedCommunitySizeIds: state.selectedCommunitySizeIds,
    selectedOrganizationTypeIds: state.selectedOrganizationTypeIds,
    selectedScaleIds: state.selectedScaleIds,
    selectedMaturityIds: state.selectedMaturityIds,
    setupTraits: state.setupTraits,
    communityStructureChipSnapshots: state.communityStructureChipSnapshots,
  };
}

/**
 * Wizard state for a template. Of an earlier draft only `identity` comes along:
 * spreading the draft would leave its agreements beside the template's.
 */
export function buildAppliedTemplateCreateFlowState(args: {
  slug: string;
  body: unknown;
  mode: "customize" | "useWithoutChanges";
  identity?: TemplateApplyIdentity;
  /** Opened inside the create flow, so Back leads to that template preview. */
  fromCreateFlow?: boolean;
}): CreateFlowState {
  const prefill = buildTemplateCustomizePrefill(args.body, args.slug);
  const details = templatePresetDetailsFromPrefill(
    prefill,
    templateChipsForSlug(args.slug)?.decisionScopes,
  );
  const pinPatch = methodSectionsPinsForHydratedSelections(prefill);
  const title = args.identity?.title?.trim();
  const communityContext = args.identity?.communityContext?.trim();
  const communityLocation = args.identity?.communityLocation?.trim();
  const communityAvatarUrl = args.identity?.communityAvatarUrl?.trim();

  const seeded: CreateFlowState = {
    ...prefill,
    ...details,
    methodSectionsPinCommitted: pinPatch,
    templateReviewBackSlug: args.slug,
    pendingTemplateAction: {
      slug: args.slug,
      mode: args.mode,
    },
  };

  if (title) seeded.title = title;
  if (communityContext) {
    seeded.communityContext = communityContext;
    seeded.summary = communityContext;
  }
  if (communityLocation) {
    seeded.communityLocation = communityLocation;
    const place = placeOf(args.identity ?? {});
    if (place) seeded.communityPlace = place;
  }
  if (communityAvatarUrl) seeded.communityAvatarUrl = communityAvatarUrl;
  if (args.identity?.communityAvatarFileName) {
    seeded.communityAvatarFileName = args.identity.communityAvatarFileName;
  }
  if (args.identity?.communitySaveEmail) {
    seeded.communitySaveEmail = args.identity.communitySaveEmail;
  }
  if (args.identity?.stakeholderEmails?.length) {
    seeded.stakeholderEmails = args.identity.stakeholderEmails;
  }
  if (args.identity?.inviteMessage) {
    seeded.inviteMessage = args.identity.inviteMessage;
  }
  if (args.identity?.previewSurfaceColor) {
    seeded.previewSurfaceColor = args.identity.previewSurfaceColor;
  }
  // Still the same saved draft: without this, Finish would leave it behind.
  if (args.identity?.serverDraftRevision) {
    seeded.serverDraftRevision = args.identity.serverDraftRevision;
  }
  if (args.identity?.selectedCommunitySizeIds?.length) {
    seeded.selectedCommunitySizeIds = args.identity.selectedCommunitySizeIds;
  }
  if (args.identity?.selectedOrganizationTypeIds?.length) {
    seeded.selectedOrganizationTypeIds =
      args.identity.selectedOrganizationTypeIds;
  }
  if (args.identity?.selectedScaleIds?.length) {
    seeded.selectedScaleIds = args.identity.selectedScaleIds;
  }
  if (args.identity?.selectedMaturityIds?.length) {
    seeded.selectedMaturityIds = args.identity.selectedMaturityIds;
  }
  if (args.identity?.setupTraits) {
    seeded.setupTraits = args.identity.setupTraits;
  }
  if (args.identity?.communityStructureChipSnapshots) {
    seeded.communityStructureChipSnapshots =
      args.identity.communityStructureChipSnapshots;
  }
  if (args.fromCreateFlow) seeded.templateReviewEntryFromCreateFlow = true;

  if (args.mode === "useWithoutChanges") {
    const sections = sectionsFromTemplateBody(args.body);
    if (sections) {
      const hasValuesSeed = seeded.selectedCoreValueIds !== undefined;
      seeded.sections = hasValuesSeed
        ? sections.filter((section) => {
            const name = (section as { categoryName?: unknown }).categoryName;
            if (typeof name !== "string") return true;
            const key = name.toLowerCase().replace(/[^a-z]+/g, "");
            return key !== "values" && key !== "corevalues";
          })
        : sections;
    }
  }

  return seeded;
}
