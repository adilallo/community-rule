import type {
  CommunityStructureChipSnapshotRow,
  CreateFlowState,
} from "../../app/(app)/create/types";
import type messages from "../../messages/en/index";
import { tickedSetupTraitIds } from "./setupTraits";

type CommunityCopy = Pick<
  typeof messages.create.community,
  "communityStructure" | "communitySize" | "setupQuestions" | "review"
>;

export type CommunityCardAnswer = { id: string; label: string };

/** A missing answer is undefined or an empty list, never placeholder text. */
export type CommunityCardAnswers = {
  name?: string;
  description?: string;
  place?: string;
  /** Main kind first. */
  kinds: CommunityCardAnswer[];
  scales: CommunityCardAnswer[];
  size?: CommunityCardAnswer;
  maturity?: CommunityCardAnswer;
  setup: CommunityCardAnswer[];
};

type LabelRow = { id: string; label: string };

function writtenText(value: string | undefined): string | undefined {
  return value?.trim() || undefined;
}

function labelledAnswers(
  ids: readonly string[] | undefined,
  rows: readonly LabelRow[],
): CommunityCardAnswer[] {
  return (ids ?? []).flatMap((id) => {
    const label = rows.find((row) => row.id === id)?.label.trim();
    return label ? [{ id, label }] : [];
  });
}

/** What the community card shows, in the card's short wording. */
export function communityCardAnswers(
  state: CreateFlowState,
  copy: CommunityCopy,
): CommunityCardAnswers {
  const snapshots = state.communityStructureChipSnapshots;
  const { organizationTypes, maturityOptions } = copy.communityStructure;
  const ticked = new Set<string>(tickedSetupTraitIds(state.setupTraits));
  return {
    name: writtenText(state.title),
    description: writtenText(state.communityContext),
    place: writtenText(state.communityLocation),
    kinds: labelledAnswers(state.selectedOrganizationTypeIds, [
      ...organizationTypes,
      ...(snapshots?.organizationTypes ?? []),
      ...(snapshots?.otherOrganizationTypes ?? []),
    ]),
    scales: labelledAnswers(
      state.selectedScaleIds,
      Object.entries(copy.review.scaleChips).map(([id, label]) => ({
        id,
        label,
      })),
    ),
    size: labelledAnswers(
      state.selectedCommunitySizeIds,
      copy.communitySize.communitySizes.map(({ id, label }) => ({
        id,
        label:
          id === "oneMember"
            ? label
            : copy.review.rows.sizePeople.replace("{label}", label),
      })),
    )[0],
    maturity: labelledAnswers(state.selectedMaturityIds, maturityOptions)[0],
    setup: copy.setupQuestions.questions
      .filter((question) => ticked.has(question.id))
      .map(({ id, shortLabel }) => ({ id, label: shortLabel })),
  };
}

function withPicked(
  rows: CommunityStructureChipSnapshotRow[],
  pickedIds: readonly string[],
): CommunityStructureChipSnapshotRow[] {
  return rows.map((row) =>
    row.state === "custom"
      ? row
      : {
          ...row,
          state: pickedIds.includes(row.id) ? "selected" : "unselected",
        },
  );
}

/**
 * Draft fields for kinds, scale or maturity changed outside the community type
 * step. That step reads its saved chip rows before the picked ids, so writing
 * only the ids would bring the old answer back when the person returns to it.
 */
export function communityAnswersPatch(
  state: CreateFlowState,
  answers: {
    /** Main kind first. */
    kinds?: readonly string[];
    scales?: readonly string[];
    maturity?: string;
  },
): Partial<CreateFlowState> {
  const saved = state.communityStructureChipSnapshots ?? {};
  const snapshots: NonNullable<
    CreateFlowState["communityStructureChipSnapshots"]
  > = { ...saved };
  const patch: Partial<CreateFlowState> = {};

  if (answers.kinds) {
    const kinds = [...new Set(answers.kinds)];
    patch.selectedOrganizationTypeIds = kinds;
    if (saved.organizationTypes) {
      snapshots.organizationTypes = withPicked(
        saved.organizationTypes,
        kinds.slice(0, 1),
      );
    }
    if (saved.otherOrganizationTypes) {
      snapshots.otherOrganizationTypes = withPicked(
        saved.otherOrganizationTypes,
        kinds.slice(1),
      );
    }
  }
  if (answers.scales) {
    patch.selectedScaleIds = [...answers.scales];
    if (saved.scale) snapshots.scale = withPicked(saved.scale, answers.scales);
  }
  if (answers.maturity) {
    patch.selectedMaturityIds = [answers.maturity];
    if (saved.maturity) {
      snapshots.maturity = withPicked(saved.maturity, [answers.maturity]);
    }
  }
  if (state.communityStructureChipSnapshots) {
    patch.communityStructureChipSnapshots = snapshots;
  }
  return patch;
}
