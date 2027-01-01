/**
 * Type definitions for the Create Rule Flow
 *
 * These types define the structure for the full-screen create rule flow,
 * including step types, state management, and context interfaces.
 */

import type { CommunityPlace } from "../../../lib/create/communityPlace";
import type { CustomMethodCardFieldBlock } from "../../../lib/create/customMethodCardFieldBlocks";
import type { MethodFacetApiSectionId } from "../../../lib/create/customRuleFacets";

/**
 * Valid step IDs for the create rule flow (URL segment after `/create/`).
 * Create Community order matches Figma; `review` closes that stage per design.
 */
export type CreateFlowStep =
  | "informational"
  | "community-name"
  | "community-size"
  | "setup-questions"
  | "community-context"
  | "community-place"
  | "community-structure"
  | "community-upload"
  | "community-save"
  | "review"
  | "core-values"
  | "communication-methods"
  | "membership-methods"
  | "decision-approaches"
  | "conflict-management"
  | "confirm-stakeholders"
  | "final-review"
  /** Branch-only URL: same UI as final-review; editing an already-published rule from completed. */
  | "edit-rule"
  | "completed";

/** String keys used by generic text-field steps for `CreateFlowState`. */
export type CreateFlowTextStateField =
  | "title"
  | "summary"
  | "communityContext"
  | "communitySaveEmail";

/**
 * Facet-backed method card stacks (`GET /api/create-flow/methods?section=`).
 * Canonical ids: {@link METHOD_FACET_API_SECTION_IDS} in `lib/create/customRuleFacets.ts`.
 */
export type CreateFlowMethodCardFacetSection = MethodFacetApiSectionId;

/**
 * Serialized chip row for `community-structure` (preset + custom labels).
 * Stored in drafts so custom chips survive refresh and server sync.
 */
export type CommunityStructureChipSnapshotRow = {
  id: string;
  label: string;
  state?: string;
};

/** Meaning + violation signals copy for a core value chip (draft + publish). */
export type CoreValueDetailEntry = {
  meaning: string;
  signals: string;
  supportText?: string;
};

/**
 * Per-chip edited sections written by the `final-review` edit modal and
 * merged back onto presets at publish time. Shapes mirror the custom-rule
 * add-method modals (see `app/(app)/create/screens/card/*`) so the same
 * field widgets can render both surfaces.
 */
export type CommunicationMethodDetailEntry = {
  corePrinciple: string;
  logisticsAdmin: string;
  codeOfConduct: string;
};

export type MembershipMethodDetailEntry = {
  eligibility: string;
  joiningProcess: string;
  expectations: string;
};

export type DecisionApproachDetailEntry = {
  corePrinciple: string;
  applicableScope: string[];
  selectedApplicableScope: string[];
  stepByStepInstructions: string;
  /**
   * Catalog presets always set this. User-authored custom cards omit it until
   * the author adds a proportion field or edits consensus in the facet form.
   */
  consensusLevel?: number;
  /**
   * The words a finished Rule prints for its level. Left out when they are the
   * ones from before the lines were reworded, so an older Rule stays as it is.
   */
  consensusLevelLine?: string;
  objectionsDeadlocks: string;
};

export type ConflictManagementDetailEntry = {
  corePrinciple: string;
  applicableScope: string[];
  selectedApplicableScope: string[];
  processProtocol: string;
  restorationFallbacks: string;
};

/**
 * Flow state for inputs across create-flow steps.
 * Validated on `PUT /api/drafts/me` via `createFlowStateSchema` (Zod + JSON safety checks).
 * Additional string keys are allowed at runtime for forward-compatible step data.
 */
export interface CreateFlowState {
  title?: string;
  summary?: string;
  /** Additional copy fields for multi-step Create Community text frames (Figma). */
  communityContext?: string;
  /** Optional city or region from the description step. */
  communityLocation?: string;
  /** The place picked for that text. Read it with `placeOf`. */
  communityPlace?: CommunityPlace;
  /** Email collected on the “Save your progress” step (Figma Flow — Text `20097:14948`). */
  communitySaveEmail?: string;
  /**
   * Public app path for the uploaded community image (e.g. `/api/uploads/{uuid}`).
   * Set after successful `POST /api/uploads` with purpose `communityAvatar`.
   */
  communityAvatarUrl?: string;
  /**
   * Original filename for the staged or uploaded community logo.
   * Lets the upload control show Replace + filename after reload, including
   * guest files that still live in IndexedDB.
   */
  communityAvatarFileName?: string;
  /**
   * Light `hsl(...)` fill for the review card when no logo is uploaded.
   * Picked once and kept on the draft so reload does not change it.
   */
  previewSurfaceColor?: string;
  /** The size band from `community-size`. One id; 100 is `thirteenToOneHundred`. */
  selectedCommunitySizeIds?: string[];
  /** Selected chip ids from `community-structure` (organization types). */
  selectedOrganizationTypeIds?: string[];
  /** Selected chip ids from `community-structure` (scale). */
  selectedScaleIds?: string[];
  /** Selected chip ids from `community-structure` (maturity). One answer scores. */
  selectedMaturityIds?: string[];
  /**
   * Setup answers that add or open cards. The setup screen writes these.
   * Stored with the draft and never published.
   */
  setupTraits?: Partial<
    Record<
      "network" | "nonvoters" | "employer" | "sponsor" | "records" | "risky",
      boolean
    >
  >;
  /**
   * Full chip lists for `community-structure` (needed so custom chips round-trip in drafts).
   * IDs alone are insufficient because custom rows are not reconstructible from copy JSON.
   */
  communityStructureChipSnapshots?: {
    organizationTypes?: CommunityStructureChipSnapshotRow[];
    otherOrganizationTypes?: CommunityStructureChipSnapshotRow[];
    scale?: CommunityStructureChipSnapshotRow[];
    maturity?: CommunityStructureChipSnapshotRow[];
  };
  /** Create Custom — core values step (max six `selectedCoreValueIds`). */
  selectedCoreValueIds?: string[];
  /** Full chip rows for core values (custom labels). */
  coreValuesChipsSnapshot?: CommunityStructureChipSnapshotRow[];
  /** User-authored detail text keyed by chip id (preset ids or custom UUIDs). */
  coreValueDetailsByChipId?: Record<string, CoreValueDetailEntry>;
  /** Create Custom — communication methods step (`/create/communication-methods`); card ids from `create.customRule.communication` presets. */
  selectedCommunicationMethodIds?: string[];
  /** Create Custom — membership / join patterns (`/create/membership-methods`); card ids from `create.customRule.membership` presets. */
  selectedMembershipMethodIds?: string[];
  /** Create Custom — decision approaches (`/create/decision-approaches`); card ids from `create.customRule.decisionApproaches` presets. */
  selectedDecisionApproachIds?: string[];
  /** Create Custom — conflict management (`/create/conflict-management`); card ids from `create.customRule.conflictManagement` presets. */
  selectedConflictManagementIds?: string[];
  /**
   * Set by **Confirm** on a method card step (`communication-methods`, etc.)
   * with ≥1 selection, cleared by an empty selection or by resetting
   * custom-rule state. It does not order the cards.
   */
  methodSectionsPinCommitted?: Partial<
    Record<CreateFlowMethodCardFacetSection, boolean>
  >;
  /**
   * User edits from the `final-review` edit modal, keyed by preset method id
   * (e.g. `"signal"`). Merged onto preset defaults at publish time so the
   * stored rule reflects the author's customizations. Edits persist to the
   * anonymous localStorage draft and signed-in server draft automatically.
   */
  communicationMethodDetailsById?: Record<
    string,
    CommunicationMethodDetailEntry
  >;
  membershipMethodDetailsById?: Record<string, MembershipMethodDetailEntry>;
  decisionApproachDetailsById?: Record<string, DecisionApproachDetailEntry>;
  /**
   * Checked “key resource” ids from the decision-approaches InfoMessageBox
   * (`amend`, `finances`, `project`, `discipline`). Selecting one also selects
   * the matching Applicable Scope chip on every decision approach.
   */
  selectedDecisionKeyResourceIds?: string[];
  conflictManagementDetailsById?: Record<
    string,
    ConflictManagementDetailEntry
  >;
  /**
   * Labels for user-authored method cards (UUID ids) added via the custom-method-card wizard.
   * Preset rows resolve from messages JSON; these entries supply title/support for publish + final-review.
   */
  customMethodCardMetaById?: Record<
    string,
    { label: string; supportText: string }
  >;
  /**
   * Custom data-field templates authored in the custom-method-card wizard (step 3).
   * Keyed by the same UUID as `customMethodCardMetaById` for that card.
   */
  customMethodCardFieldBlocksById?: Record<string, CustomMethodCardFieldBlock[]>;
  /**
   * Set when a user starts from a template (Customize or Use without changes).
   * Kept for the rest of the wizard so community setup is skipped, decks skip
   * the engine, and Back knows which path it is. Customize walks values and
   * the four decks; Use without changes runs name, description, place, and
   * photo, then final review. Cleared when the flow is reset.
   */
  pendingTemplateAction?: {
    slug: string;
    mode: "customize" | "useWithoutChanges";
  };
  /**
   * Template-review slug to return to from Customize values or from
   * Use-without-changes name. Cleared when the flow state is cleared.
   */
  templateReviewBackSlug?: string;
  /**
   * True when the user opened `/create/review-template/{slug}` from the create
   * wizard (`/create/templates` after `/create/review`). Persisted so Back
   * from template review targets `/create/review` and so returning from
   * `confirm-stakeholders` can re-apply `?fromFlow=1` on the template URL.
   */
  templateReviewEntryFromCreateFlow?: boolean;
  /**
   * When set, **Publish** and signed-in **Save & Exit** update this published
   * rule (PATCH) instead of POSTing a new rule or only saving a draft.
   */
  editingPublishedRuleId?: string;
  /**
   * What that Rule said when these changes were started, from
   * `publishedRuleVersion`. Missing on drafts from before this was kept.
   */
  editingRuleVersion?: string;
  /**
   * Every card of a finished Rule in the order it holds them, set when the Rule
   * is opened for editing. The library's order would move the cards about.
   */
  storedCardIds?: string[];
  /**
   * Cards whose text a finished Rule printed in words today's library would
   * replace. While `true`, a save prints that text as it stands, because
   * people have agreed to it. `false` once the card is changed or added again.
   * A finished Rule always opens with this, also when it is empty.
   */
  cardsKeepingStoredWords?: Record<string, boolean>;
  currentStep?: CreateFlowStep;
  /** Section drafts; structure will tighten as steps persist real shapes. */
  sections?: Record<string, unknown>[];
  /**
   * Stakeholder invite emails (confirm-stakeholders step). Normalized on the server;
   * invites are sent at first publish (`POST /api/rules`).
   */
  stakeholderEmails?: string[];
  /**
   * The invite step's optional message. Goes into the mails of one send and
   * must never reach the Rule's document, a copy or an export.
   */
  inviteMessage?: string;
  /** What older drafts have instead. Never published. */
  howToSuggestChanges?: string;
  /** Addresses whose invitations did not send on the last publish. */
  failedInviteEmails?: string[];
  /**
   * Everyone this draft's Send has tried, kept while the send is unfinished so
   * that taking a person off the list also takes back their invitation.
   * `newRule` is false when the send followed an edit of a finished Rule.
   * `sent` names those whose mail certainly went out.
   */
  inviteAttempt?: { emails: string[]; newRule: boolean; sent?: string[] };
  /** `updatedAt` of the saved draft these answers came from or went into. */
  serverDraftRevision?: string;
  /** `answersVersion` when Finish was last pressed for a new Rule. */
  lastFinish?: string;
  /** This draft's first answer has been counted, or is from before that began. */
  startCounted?: boolean;
  /** Extra step-specific fields (must be JSON-serializable for server draft sync). */
  [key: string]: unknown;
}

/**
 * Where the draft on the page was read. `unread`: the account may hold one that
 * could not be loaded.
 */
export type CreateFlowDraftSource = "browser" | "account" | "unread";

/**
 * Context value interface for CreateFlowContext
 * Provides state management and navigation capabilities
 */
export interface CreateFlowContextValue {
  state: CreateFlowState;
  currentStep: CreateFlowStep | null;
  /** `typed`: a person typed this, so the stored draft must not replace it. */
  updateState: (
    _updates: Partial<CreateFlowState>,
    _options?: { typed?: boolean },
  ) => void;
  /**
   * Replace entire flow state (e.g. hydrate from server draft), or compute the
   * next state from the previous snapshot (atomic read-modify-write).
   */
  replaceState: (
    _next:
      | CreateFlowState
      | ((_prev: CreateFlowState) => CreateFlowState),
  ) => void;
  /**
   * Reset flow state and clear anonymous localStorage draft keys when present.
   * A draft that another tab stored beside a finished Rule's edit stays there.
   * Leaves the words kept on cards: only the caller knows whose go with this
   * draft (`clearCardWordsOf`).
   */
  clearState: () => void;
  /**
   * Scrub only the Create Custom stage selections (core values, communication,
   * membership, decision approaches, conflict management) from state. Keeps
   * the community stage (title, context, size, structure) intact so users can
   * re-enter the custom-rule flow from `/create/review` with a clean slate
   * after a prior "Customize template" prefill.
   */
  resetCustomRuleSelections: () => void;
  /**
   * Mark a method card step as confirmed (set from the footer Confirm).
   */
  setMethodSectionsPinCommitted: (
    section: CreateFlowMethodCardFacetSection,
    committed: boolean,
  ) => void;
  /**
   * True after the user has edited any control inside the wizard. Screens flip
   * it via {@link markCreateFlowInteraction} from their event handlers.
   *
   * Current consumers: {@link SignedInDraftHydration} and
   * {@link PostLoginDraftTransfer} — answers given while the account's draft
   * loads are laid over it instead of being replaced by it. Save and exit visibility is
   * `shouldOfferCreateFlowSaveAndExit` in `utils/flowSteps.ts`, not this flag.
   */
  interactionTouched: boolean;
  markCreateFlowInteraction: () => void;
  /**
   * True once the draft kept in this browser is in `state`, or there is none.
   * It waits for the session, and for a draft on its way from the account.
   */
  draftRead: boolean;
  /**
   * Holds `draftRead` back until the returned function is called. Each caller
   * releases only its own wait: two loads can overlap when the address changes.
   */
  waitForAccountDraft: () => () => void;
  draftSource: CreateFlowDraftSource;
  setDraftSource: (_source: CreateFlowDraftSource) => void;
  /**
   * True while another tab's draft is stored and this page still holds changes
   * to a finished Rule. Nothing on this page is stored then.
   */
  isBesideOtherDraft: boolean;
  /** True while the browser refuses to store what this page holds. */
  isDraftRefused: boolean;
  /** `check` says whether the page holds changes to a finished Rule that are not saved. */
  setUnsavedEditCheck: (_check: () => boolean) => void;
  /**
   * `stepFor` says which step this page stands for with a given draft. A draft
   * from another tab is shown with it, so neither tab stores the step again.
   */
  setStepForDraft: (
    _stepFor: (_draft: CreateFlowState) => CreateFlowState["currentStep"],
  ) => void;
  /**
   * Keeps the card's color with the draft on the page. A page picks it on its
   * own, so it is not stored for a draft that another tab has just stored.
   */
  keepSurfaceColor: (_color: string) => void;
  /** Goes up with each {@link loadAccountDraft}. */
  accountDraftAttempt: number;
  /** Reads the account's draft again, after a load that failed. */
  loadAccountDraft: () => void;
}
