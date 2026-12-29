import { z } from "zod";
import { FLOW_STEP_ORDER } from "../../../app/(app)/create/utils/flowSteps";
import { customMethodCardFieldBlocksByIdSchema } from "../../../lib/create/customMethodCardFieldBlocks";
import {
  CUSTOM_METHOD_CARD_WIZARD_MAX_DESCRIPTION_CHARS,
  CUSTOM_METHOD_CARD_WIZARD_MAX_FIELD_CHARS,
} from "../../../lib/create/customMethodCardWizardConstants";
import {
  type CommunityPlace,
  placeOf,
} from "../../../lib/create/communityPlace";
import {
  HOW_TO_SUGGEST_CHANGES_MAX,
  withoutHowToSuggestChanges,
} from "../../../lib/create/howToSuggestChanges";
import {
  INVITE_MESSAGE_DRAFT_MAX,
  INVITE_MESSAGE_MAX,
  inviteMessageIsTooLong,
  tidyInviteMessage,
} from "../../../lib/create/inviteMessage";
import { EMAIL_MAX_LEN } from "../../../lib/create/isValidCreateFlowSaveEmail";
import { withoutPickedPlace } from "../../../lib/create/publishedRuleAnalytics";
import { MAX_LISTED_EMAILS } from "../../../lib/create/stakeholderLimits";
import { withoutExtraSections } from "../../../lib/create/withoutExtraSections";
import { isValidUploadFileId } from "../uploads/uploadConstants";
import { assertPlainJsonValue, DEFAULT_PLAIN_JSON_LIMITS } from "./plainJson";

const flowStepTuple = FLOW_STEP_ORDER as unknown as [string, ...string[]];

const createFlowStepSchema = z.enum(flowStepTuple);

const communityStructureChipSnapshotRowSchema = z.object({
  id: z.string().max(200),
  label: z.string().max(2000),
  state: z.string().max(32).optional(),
});

const communityStructureChipSnapshotsSchema = z
  .object({
    organizationTypes: z.array(communityStructureChipSnapshotRowSchema).optional(),
    otherOrganizationTypes: z
      .array(communityStructureChipSnapshotRowSchema)
      .optional(),
    scale: z.array(communityStructureChipSnapshotRowSchema).optional(),
    maturity: z.array(communityStructureChipSnapshotRowSchema).optional(),
  })
  .strict();

const coreValueDetailEntrySchema = z.object({
  meaning: z.string().max(8000),
  signals: z.string().max(8000),
  supportText: z.string().max(2000).optional(),
});

/**
 * Final-review edit modal details per group, merged onto preset defaults at
 * publish time. Shapes mirror the custom-rule add-method modals.
 */
const communicationMethodDetailEntrySchema = z.object({
  corePrinciple: z.string().max(8000),
  logisticsAdmin: z.string().max(8000),
  codeOfConduct: z.string().max(8000),
});

const membershipMethodDetailEntrySchema = z.object({
  eligibility: z.string().max(8000),
  joiningProcess: z.string().max(8000),
  expectations: z.string().max(8000),
});

const decisionApproachDetailEntrySchema = z.object({
  corePrinciple: z.string().max(8000),
  applicableScope: z.array(z.string().max(2000)).max(50),
  selectedApplicableScope: z.array(z.string().max(2000)).max(50),
  stepByStepInstructions: z.string().max(8000),
  consensusLevel: z.number().int().min(0).max(100).optional(),
  consensusLevelLine: z.string().max(2000).optional(),
  objectionsDeadlocks: z.string().max(8000),
});

const conflictManagementDetailEntrySchema = z.object({
  corePrinciple: z.string().max(8000),
  applicableScope: z.array(z.string().max(2000)).max(50),
  selectedApplicableScope: z.array(z.string().max(2000)).max(50),
  processProtocol: z.string().max(8000),
  restorationFallbacks: z.string().max(8000),
});

const customMethodCardMetaEntrySchema = z.object({
  label: z.string().max(CUSTOM_METHOD_CARD_WIZARD_MAX_FIELD_CHARS),
  supportText: z.string().max(CUSTOM_METHOD_CARD_WIZARD_MAX_DESCRIPTION_CHARS),
});

/** One invitation at a time: trimmed, lowercased, and refused when it is no address. */
const stakeholderEmailSchema = z
  .string()
  .max(320)
  .transform((s) => s.trim().toLowerCase())
  .pipe(z.string().email());

/**
 * Any text, or one bad address would refuse the whole Rule or draft. Publishing
 * sorts the bad ones out and names them. This caps the size only: the routes
 * know the owner's address and count the people with `overReaderCap()`.
 */
const stakeholderEmailListSchema = z
  .array(z.string().transform((s) => s.trim().toLowerCase()))
  .max(MAX_LISTED_EMAILS);

/** Checked before anything is saved or sent, so a refusal loses nothing. */
const inviteMessageSchema = z
  .string()
  .refine((message) => !inviteMessageIsTooLong(message), {
    message: `The message can have ${INVITE_MESSAGE_MAX} characters at most.`,
  })
  .transform(tidyInviteMessage);

export { MAX_STAKEHOLDER_EMAILS } from "../../../lib/create/stakeholderLimits";

/**
 * Published rule `document` column: arbitrary JSON object with safety bounds,
 * and never a picked place or sections of what is not in the Rule.
 */
export const publishedRuleDocumentSchema = z
  .record(z.string(), z.unknown())
  .superRefine((doc, ctx) => {
    const err = assertPlainJsonValue(doc, 0, DEFAULT_PLAIN_JSON_LIMITS);
    if (err) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: err,
      });
    }
  })
  .transform(withoutPickedPlace)
  .transform(withoutExtraSections);

const placeNameSchema = z.string().min(1).max(200);

export const communityPlaceSchema = z.object({
  id: z.number().int().positive(),
  label: placeNameSchema,
  name: placeNameSchema,
  county: placeNameSchema.nullable(),
  state: placeNameSchema.nullable(),
  country: placeNameSchema,
}) as z.ZodType<CommunityPlace>;

/**
 * Create-flow draft payload: known optional fields plus passthrough for future steps.
 * Full tree must satisfy {@link assertPlainJsonValue}.
 */
export const createFlowStateSchema = z
  .object({
    title: z.string().max(500).optional(),
    summary: z.string().max(8000).optional(),
    communityContext: z.string().max(200).optional(),
    communityLocation: z.string().max(200).optional(),
    // A place the page got wrong must not cost the person their draft.
    communityPlace: communityPlaceSchema.optional().catch(undefined),
    communitySaveEmail: z.string().max(320).optional(),
    communityAvatarUrl: z.string().max(512).optional(),
    communityAvatarFileName: z.string().max(255).optional(),
    previewSurfaceColor: z
      .string()
      .max(32)
      .regex(/^hsl\(\d{1,3}, \d{1,3}%, \d{1,3}%\)$/)
      .optional(),
    selectedCommunitySizeIds: z.array(z.string()).optional(),
    selectedOrganizationTypeIds: z.array(z.string()).optional(),
    selectedScaleIds: z.array(z.string()).optional(),
    selectedMaturityIds: z.array(z.string()).optional(),
    setupTraits: z
      .object({
        network: z.boolean().optional(),
        nonvoters: z.boolean().optional(),
        employer: z.boolean().optional(),
        sponsor: z.boolean().optional(),
        records: z.boolean().optional(),
        risky: z.boolean().optional(),
      })
      .optional(),
    communityStructureChipSnapshots:
      communityStructureChipSnapshotsSchema.optional(),
    selectedCoreValueIds: z.array(z.string()).max(200).optional(),
    coreValuesChipsSnapshot: z
      .array(communityStructureChipSnapshotRowSchema)
      .optional(),
    coreValueDetailsByChipId: z
      .record(coreValueDetailEntrySchema)
      .optional(),
    selectedCommunicationMethodIds: z.array(z.string()).max(200).optional(),
    selectedMembershipMethodIds: z.array(z.string()).max(200).optional(),
    selectedDecisionApproachIds: z.array(z.string()).max(200).optional(),
    selectedDecisionKeyResourceIds: z.array(z.string().max(80)).max(20).optional(),
    selectedConflictManagementIds: z.array(z.string()).max(200).optional(),
    communicationMethodDetailsById: z
      .record(communicationMethodDetailEntrySchema)
      .optional(),
    membershipMethodDetailsById: z
      .record(membershipMethodDetailEntrySchema)
      .optional(),
    decisionApproachDetailsById: z
      .record(decisionApproachDetailEntrySchema)
      .optional(),
    conflictManagementDetailsById: z
      .record(conflictManagementDetailEntrySchema)
      .optional(),
    customMethodCardMetaById: z
      .record(z.string().max(80), customMethodCardMetaEntrySchema)
      .optional(),
    customMethodCardFieldBlocksById: customMethodCardFieldBlocksByIdSchema,
    methodSectionsPinCommitted: z
      .object({
        communication: z.boolean().optional(),
        membership: z.boolean().optional(),
        decisionApproaches: z.boolean().optional(),
        conflictManagement: z.boolean().optional(),
      })
      .strict()
      .optional(),
    pendingTemplateAction: z
      .object({
        slug: z.string().max(200),
        mode: z.enum(["customize", "useWithoutChanges"]),
      })
      .strict()
      .optional(),
    templateReviewBackSlug: z.string().max(200).optional(),
    templateReviewEntryFromCreateFlow: z.boolean().optional(),
    editingPublishedRuleId: z.string().max(200).optional(),
    editingRuleVersion: z.string().max(40).optional(),
    storedCardIds: z.array(z.string()).max(800).optional(),
    cardsKeepingStoredWords: z.record(z.boolean()).optional(),
    currentStep: createFlowStepSchema.optional(),
    serverDraftRevision: z.string().max(40).optional(),
    lastFinish: z.string().max(40).optional(),
    sections: z.array(z.unknown()).optional(),
    stakeholderEmails: stakeholderEmailListSchema.optional(),
    inviteMessage: z.string().max(INVITE_MESSAGE_DRAFT_MAX).optional(),
    /** Still in older drafts. It goes no further than here. */
    howToSuggestChanges: z.string().max(HOW_TO_SUGGEST_CHANGES_MAX).optional(),
  })
  .passthrough()
  .transform((data) => {
    if (placeOf(data)) return data;
    const words = { ...data };
    delete words.communityPlace;
    return words;
  })
  .superRefine((data, ctx) => {
    const err = assertPlainJsonValue(data, 0, DEFAULT_PLAIN_JSON_LIMITS);
    if (err) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: err });
    }
  });

/** A saved draft's `updatedAt`: the draft's id is the same for every save. */
export const draftRevisionSchema = z
  .string()
  .datetime()
  .transform((value) => new Date(value));

const publishRuleFieldsSchema = z.object({
  title: z
    .string()
    .max(48)
    .transform((s) => s.trim())
    .refine((s) => s.length > 0, { message: "title required" }),
  summary: z
    .union([z.string().max(8000), z.null()])
    .optional()
    .transform((val) => {
      if (val === undefined || val === null) {
        return null;
      }
      const t = val.trim();
      return t.length > 0 ? t : null;
    }),
  // A page opened before the message replaced these words still sends them.
  document: publishedRuleDocumentSchema.transform((document) =>
    withoutHowToSuggestChanges(document),
  ),
  // A place the page got wrong must not cost the person their Rule.
  communityPlace: communityPlaceSchema.optional().catch(undefined),
  stakeholderEmails: stakeholderEmailListSchema.optional(),
  inviteMessage: inviteMessageSchema.optional(),
  /** A guest sends the same one with every Finish of one draft. */
  finishId: z
    .string()
    .regex(/^[0-9a-f]{64}$/, "Invalid finishId")
    .optional(),
  /** Milliseconds, up to the last year the database client can write: 9999. */
  finishPressedAt: z
    .number()
    .int()
    .positive()
    .max(253402300799999)
    .transform((ms) => new Date(ms))
    .optional(),
  /** Which saved draft this Rule was made from. Without it no draft is cleared. */
  draft: z
    .object({
      revision: draftRevisionSchema.optional(),
      answers: z.string().min(1).max(40),
    })
    .optional(),
});

export const publishRuleBodySchema = publishRuleFieldsSchema.refine(
  (body) => body.finishId === undefined || body.finishPressedAt !== undefined,
  {
    message: "finishPressedAt required with finishId",
    path: ["finishPressedAt"],
  },
);

export type PublishRuleBody = z.infer<typeof publishRuleBodySchema>;

export const patchRuleShareBodySchema = z.object({
  visibility: z.enum(["private", "shared_by_link", "public_and_featured"]),
  communityAgreed: z.boolean().optional(),
});

export type PatchRuleShareBody = z.infer<typeof patchRuleShareBodySchema>;

const optionalAgreementLine = z
  .union([z.string().max(500), z.null()])
  .optional()
  .transform((val) => {
    if (val === undefined || val === null) return null;
    const t = val.trim();
    return t.length > 0 ? t : null;
  });

export const patchRuleAgreementBodySchema = z.object({
  date: optionalAgreementLine,
  how: optionalAgreementLine,
});

export type PatchRuleAgreementBody = z.infer<typeof patchRuleAgreementBodySchema>;

export const postRuleStakeholderBodySchema = z.object({
  email: stakeholderEmailSchema,
  message: inviteMessageSchema.optional(),
});

const UPLOAD_PATH = "/api/uploads/";

export const makeCopyRuleBodySchema = z.object({
  title: z
    .string()
    .max(48)
    .transform((s) => s.trim())
    .refine((s) => s.length > 0, { message: "title required" }),
  communityAvatarUrl: z
    .string()
    .refine(
      (s) =>
        s.startsWith(UPLOAD_PATH) &&
        isValidUploadFileId(s.slice(UPLOAD_PATH.length)),
      { message: "an uploaded file required" },
    )
    .optional(),
});

export type MakeCopyRuleBody = z.infer<typeof makeCopyRuleBodySchema>;

export const resendExpiredStakeholderInviteBodySchema = z.object({
  token: z.string().min(10).max(200),
  email: stakeholderEmailSchema,
});

export type ResendExpiredStakeholderInviteBody = z.infer<
  typeof resendExpiredStakeholderInviteBodySchema
>;

export type PostRuleStakeholderBody = z.infer<
  typeof postRuleStakeholderBodySchema
>;

/** Dedupe and drop the publisher’s own email (`emails` need not be pre-normalized). */
export function uniqueStakeholderEmailsForPublish(
  emails: string[] | undefined,
  publisherEmailNormalized: string,
): string[] {
  if (!emails?.length) return [];
  const pub = publisherEmailNormalized.trim().toLowerCase();
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of emails) {
    const e = raw.trim().toLowerCase();
    if (e === "" || e === pub || seen.has(e)) continue;
    seen.add(e);
    out.push(e);
  }
  return out;
}

export const putDraftBodySchema = z.object({
  payload: createFlowStateSchema,
});
export type CreateFlowStateValidated = z.infer<typeof createFlowStateSchema>;

export const deleteAccountBodySchema = z.object({ userId: z.string() });

export const magicLinkRequestBodySchema = z.object({
  email: z.string().max(EMAIL_MAX_LEN),
  next: z.string().optional(),
  draft: createFlowStateSchema.optional(),
});
export type MagicLinkRequestBody = z.infer<typeof magicLinkRequestBodySchema>;
