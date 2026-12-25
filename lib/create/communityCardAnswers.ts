import type { CreateFlowState } from "../../app/(app)/create/types";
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

function writtenText(value: string | undefined): string | undefined {
  return value?.trim() || undefined;
}

function labelledAnswers(
  ids: readonly string[] | undefined,
  rows: readonly CommunityCardAnswer[],
): CommunityCardAnswer[] {
  return (ids ?? []).flatMap((id) => {
    const label = rows.find((row) => row.id === id)?.label.trim();
    return label ? [{ id, label }] : [];
  });
}

/** The kinds a person can pick, with the ones they typed at the end. */
function communityKindChoices(
  state: CreateFlowState,
  copy: CommunityCopy,
  row: "organizationTypes" | "otherOrganizationTypes",
): CommunityCardAnswer[] {
  const presets = copy.communityStructure.organizationTypes;
  const typed = (state.communityStructureChipSnapshots?.[row] ?? []).filter(
    ({ id, label, state: chipState }) =>
      chipState !== "custom" &&
      label.trim() &&
      !presets.some((preset) => preset.id === id),
  );
  return [...presets, ...typed].map(({ id, label }) => ({ id, label }));
}

function communityScaleChoices(
  copy: CommunityCopy,
): CommunityCardAnswer[] {
  return Object.entries(copy.review.scaleChips).map(([id, label]) => ({
    id,
    label,
  }));
}

function communitySizeChoices(
  copy: CommunityCopy,
): CommunityCardAnswer[] {
  return copy.communitySize.communitySizes.map(({ id, label }) => ({
    id,
    label:
      id === "oneMember"
        ? label
        : copy.review.sizePeople.replace("{label}", label),
  }));
}

/** What the community card shows, in the card's short wording. */
export function communityCardAnswers(
  state: CreateFlowState,
  copy: CommunityCopy,
): CommunityCardAnswers {
  const ticked = new Set<string>(tickedSetupTraitIds(state.setupTraits));
  return {
    name: writtenText(state.title),
    description: writtenText(state.communityContext),
    place: writtenText(state.communityLocation),
    kinds: labelledAnswers(state.selectedOrganizationTypeIds, [
      ...communityKindChoices(state, copy, "organizationTypes"),
      ...communityKindChoices(state, copy, "otherOrganizationTypes"),
    ]),
    scales: labelledAnswers(state.selectedScaleIds, communityScaleChoices(copy)),
    size: labelledAnswers(
      state.selectedCommunitySizeIds,
      communitySizeChoices(copy),
    )[0],
    maturity: labelledAnswers(
      state.selectedMaturityIds,
      copy.communityStructure.maturityOptions,
    )[0],
    setup: copy.setupQuestions.questions
      .filter((question) => ticked.has(question.id))
      .map(({ id, shortLabel }) => ({ id, label: shortLabel })),
  };
}
